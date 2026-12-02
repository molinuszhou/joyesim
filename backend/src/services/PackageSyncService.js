const { airalo, Cached } = require('../config/airalo');
const { executeQuery, executeTransaction } = require('../config/database');
const EmailServiceImpl = require('../servicesimpl/EmailServiceImpl');
const DiscountService = require('./DiscountService');
const OperatorCacheService = require('./OperatorCacheService');
const { getLogger } = require('../config/logger');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const https = require('https');
const http = require('http');

/**
 * 套餐同步服务
 * 负责定时从Airalo API获取套餐数据并同步到数据库
 */
class PackageSyncService {
  constructor() {
    this.logger = getLogger('sync');
    this.isRunning = false;
    this.syncInterval = null;
    this.imageDownloadQueue = [];
    this.isDownloadingImages = false;
    this.lastSyncTime = null;
    this.nextSyncTime = null;
    this.emailService = new EmailServiceImpl();
    this.discountService = new DiscountService();
    this.operatorCacheService = new OperatorCacheService();
    // 优化并发度：提高并发以加快速度，同时避免连接池耗尽
    this.packageConcurrency = 15;
    this.operatorConcurrency = 10;
    this.operatorPackageConcurrency = 8;
    // coverage 相关操作保持较低并发以减少死锁
    this.coverageConcurrency = 5;
    this.networkConcurrency = 8;
    this.coverageCountryConcurrency = 8;
    this.resetSyncContext();
  }

  /**
   * 重置本次同步所需的上下文状态
   */
  resetSyncContext() {
    this.operatorDbIdMap = new Map();
    this.packageDbIdMap = new Map();
    this.processedOperatorIds = new Set();
    this.processedPackageIds = new Set();
    this.seenOperatorExternalIds = new Set();
    this.seenPackageExternalIds = new Set();
    this.currentSyncTimestamp = null;
    this.existingOperatorIds = [];
    this.existingPackageIds = [];
    this.errorStats = {
      operatorErrors: 0,
      packageErrors: 0,
      coverageErrors: 0,
      priceErrors: 0,
      networkErrors: 0,
      countryErrors: 0
    };
    this.criticalErrors = [];
    this.hasCriticalError = false;
  }

  async resetRelatedTables() {
    const tables = [
      'package_prices',
      'coverage_countries',
      'networks',
      'coverages'
    ];

    for (const table of tables) {
      try {
        await this.executeQueryWithDeadlockRetry(`DELETE FROM ${table}`);
        await this.executeQueryWithDeadlockRetry(`ALTER TABLE ${table} AUTO_INCREMENT = 1`);
        this.logger.info(`已重置表 ${table}`);
      } catch (error) {
        this.handleError(`重置关联表 ${table} 失败`, error, { table }, true);
        throw error;
      }
    }
  }

  /**
   * 启动定时同步服务
   * @param {number} intervalHours - 同步间隔（小时），默认12小时
   */
  async startSync(intervalHours = 12) {
    if (this.isRunning) {
      this.logger.warn('套餐同步服务已在运行中');
      return;
    }

    this.logger.info(`启动套餐同步服务，间隔: ${intervalHours}小时`);
    this.isRunning = true;

    // 立即执行一次同步
    await this.syncPackages();

    // 设置定时器，每隔指定小时执行一次
    const intervalMs = intervalHours * 60 * 60 * 1000;
    this.nextSyncTime = new Date(Date.now() + intervalMs);
    this.syncInterval = setInterval(async () => {
      await this.syncPackages();
      this.nextSyncTime = new Date(Date.now() + intervalMs);
    }, intervalMs);
  }

  /**
   * 停止定时同步服务
   */
  stopSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    this.isRunning = false;
    this.logger.info('套餐同步服务已停止');
  }

  /**
   * 同步套餐数据
   */
  async syncPackages() {
    try {
      this.logger.info('开始同步套餐数据...');
      
      // const pricesBefore = await this.getUniquePricesFromDatabase();
      // console.log(`同步前数据库中的唯一价格数量: ${pricesBefore.length}`);
      
      // 清空缓存
      await Cached.clearCache();

      // 获取所有套餐数据
      // 如果SDK调用失败（可能是token过期），尝试刷新token后重试
      let result;
      try {
        result = await airalo.getAllPackages(false, null, null);
      } catch (error) {
        // 检查是否是401错误或token相关错误
        const isAuthError = error?.response?.status === 401 || 
                           error?.status === 401 ||
                           (error?.message && (error.message.includes('401') || error.message.includes('Unauthorized')));
        
        if (isAuthError) {
          this.logger.warn('⚠️ 套餐同步遇到401错误，尝试刷新token后重试...');
          const { tokenManager } = require('../config/airalo');
          await tokenManager.refreshToken(true);
          result = await airalo.getAllPackages(false, null, null);
        } else {
          throw error;
        }
      }
      
      const packages = result.data;
      if (!packages || !Array.isArray(packages)) {
        this.logger.error('获取套餐数据失败或数据格式不正确');
        return;
      }

      this.logger.info(`获取到 ${packages.length} 个套餐数据`);

      // 记录同步时间戳 & 初始化上下文
      this.currentSyncTimestamp = new Date();
      const existingOperatorIds = await this.getExistingOperatorIds();
      const existingPackageIds = await this.getExistingPackageIds();
      this.resetSyncContext();
      this.currentSyncTimestamp = new Date();
      this.existingOperatorIds = existingOperatorIds;
      this.existingPackageIds = existingPackageIds;

      // 预清理关联表，确保重新插入时自增ID从1开始
      await this.resetRelatedTables();

      // 2. 从API返回的数据中提取所有价格（去重）
      // const pricesFromAPI = this.extractUniquePricesFromPackages(packages);
      // console.log(`API返回的唯一价格数量: ${pricesFromAPI.length}`);

      // 并发处理套餐数据（可配置并发数）
      await this.processPackagesConcurrently(packages, this.packageConcurrency);
      this.checkCriticalErrors();

      // 将本次未出现的记录标记为失效
      await this.deactivateStaleOperators();
      await this.deactivateStalePackages();
      this.checkCriticalErrors();

      // 3. 同步后获取数据库中的所有价格（去重）
      // const pricesAfter = await this.getUniquePricesFromDatabase();
      // console.log(`同步后数据库中的唯一价格数量: ${pricesAfter.length}`);

      // 4. 比较价格变化并发送邮件通知（按需开启）
      // this.comparePricesAndNotify(pricesBefore, pricesAfter);

      // 开始异步下载图片
      await this.startImageDownload();

      // 同步 countries 和 coverages 到 Redis
      try {
        await this.operatorCacheService.syncOperatorDataToRedis();
      } catch (error) {
        this.logger.error('同步运营商数据到 Redis 失败:', error);
      }

      this.lastSyncTime = new Date();
      this.logSyncSummary();
      this.logger.info('套餐数据同步完成');
    } catch (error) {
      this.handleError('同步套餐数据时发生严重错误', error);
      this.logSyncSummary();
    }
  }

  logSyncSummary() {
    const totalErrors = this.errorStats.totalErrors || 0;
    if (totalErrors > 0) {
      this.logger.warn(`同步错误统计 - 总错误数: ${totalErrors}, 运营商: ${this.errorStats.operatorErrors}, 套餐: ${this.errorStats.packageErrors}, 覆盖范围: ${this.errorStats.coverageErrors}, 网络: ${this.errorStats.networkErrors}, 国家: ${this.errorStats.countryErrors}, 价格: ${this.errorStats.priceErrors}`);
    }
  }

  async processPackagesConcurrently(packages, concurrency = 10) {
    await this.runWithConcurrency(
      packages,
      packageData => this.processPackageData(packageData),
      {
        concurrency,
        onError: (error, packageData) => {
          this.handleError('并发处理套餐数据失败', error, { slug: packageData?.slug });
        }
      }
    );
  }

  async processPackageData(packageData) {
    try {
      const { slug, country_code, operators } = packageData;
      if (!operators || !Array.isArray(operators)) {
        return;
      }

      await this.runWithConcurrency(
        operators,
        operator => this.processOperator(operator, slug, country_code),
        {
          concurrency: this.operatorConcurrency,
          onError: (error, operator) => {
            this.handleError('并发处理运营商数据失败', error, {
              slug: packageData?.slug,
              operatorId: operator?.id
            });
          }
        }
      );
    } catch (error) {
      this.handleError('处理套餐数据时发生错误', error, { slug: packageData?.slug });
    }
  }

  /**
   * 插入运营商数据
   * @param {Object} operator - 运营商数据
   * @param {string} citySlug - 城市标识
   * @param {string} countryCode - 国家代码
   */
  async processOperator(operator, citySlug, countryCode) {
    try {
      if (!operator || operator.id === undefined || operator.id === null) {
        return;
      }

      const operatorDbId = await this.upsertOperatorRecord(operator, citySlug, countryCode);

      if (!operatorDbId) {
        return;
      }

      await this.syncCoverages(operatorDbId, operator.coverages);
      await this.syncCoverageCountries(operatorDbId, operator.countries);

      if (Array.isArray(operator.packages)) {
        await this.runWithConcurrency(
          operator.packages,
          packageItem => this.upsertPackageRecord(packageItem, operatorDbId),
          {
            concurrency: this.operatorPackageConcurrency,
            onError: (error, packageItem) => {
              this.handleError('并发处理运营商套餐数据失败', error, {
                operatorId: operator?.id,
                packageId: packageItem?.id
              });
            }
          }
        );
      }
    } catch (error) {
      this.errorStats.operatorErrors++;
      this.handleError('处理运营商数据时发生错误', error, { operatorId: operator?.id });
    }
  }

  async upsertOperatorRecord(operator, citySlug, countryCode) {
    try {
      const {
        id,
        style,
        gradient_start,
        gradient_end,
        type,
        is_prepaid,
        title,
        esim_type,
        warning,
        apn_type,
        apn_value,
        is_roaming,
        info,
        image,
        plan_type,
        activation_policy,
        is_kyc_verify,
        rechargeability,
        other_info,
        install_window_days,
        topup_grace_window_days,
        apn
      } = operator;

      const operatorId = String(id);
      const infoStr = Array.isArray(info) ? info.join(',') : (info || '');
      const imageFileName = image?.url ? path.basename(image.url) : null;
      const lastSyncedAt = this.currentSyncTimestamp || new Date();

      const operatorSql = `
        INSERT INTO operators (
          operator_id, city_slug, country_code, style, gradient_start, gradient_end, type,
          is_prepaid, title, esim_type, warning, apn_type, apn_value,
          is_roaming, info, image_url, image_width, image_height, plan_type,
          activation_policy, is_kyc_verify, rechargeability, other_info,
          install_window_days, topup_grace_window_days, apn_ios_type,
          apn_ios_value, apn_android_type, apn_android_value,
          is_active, last_synced_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          city_slug = VALUES(city_slug),
          country_code = VALUES(country_code),
          style = VALUES(style),
          gradient_start = VALUES(gradient_start),
          gradient_end = VALUES(gradient_end),
          type = VALUES(type),
          is_prepaid = VALUES(is_prepaid),
          title = VALUES(title),
          esim_type = VALUES(esim_type),
          warning = VALUES(warning),
          apn_type = VALUES(apn_type),
          apn_value = VALUES(apn_value),
          is_roaming = VALUES(is_roaming),
          info = VALUES(info),
          image_url = VALUES(image_url),
          image_width = VALUES(image_width),
          image_height = VALUES(image_height),
          plan_type = VALUES(plan_type),
          activation_policy = VALUES(activation_policy),
          is_kyc_verify = VALUES(is_kyc_verify),
          rechargeability = VALUES(rechargeability),
          other_info = VALUES(other_info),
          install_window_days = VALUES(install_window_days),
          topup_grace_window_days = VALUES(topup_grace_window_days),
          apn_ios_type = VALUES(apn_ios_type),
          apn_ios_value = VALUES(apn_ios_value),
          apn_android_type = VALUES(apn_android_type),
          apn_android_value = VALUES(apn_android_value),
          is_active = 1,
          last_synced_at = VALUES(last_synced_at),
          updated_at = CURRENT_TIMESTAMP
      `;

      const operatorParams = [
        operatorId,
        citySlug,
        countryCode,
        style,
        gradient_start,
        gradient_end,
        type,
        is_prepaid ? 1 : 0,
        title,
        esim_type,
        warning,
        apn_type,
        apn_value,
        is_roaming ? 1 : 0,
        infoStr,
        imageFileName,
        image?.width,
        image?.height,
        plan_type,
        activation_policy,
        is_kyc_verify ? 1 : 0,
        rechargeability ? 1 : 0,
        other_info,
        install_window_days,
        topup_grace_window_days,
        apn?.ios?.apn_type,
        apn?.ios?.apn_value,
        apn?.android?.apn_type,
        apn?.android?.apn_value,
        1,
        lastSyncedAt
      ];

      const operatorResult = await this.executeQueryWithDeadlockRetry(
        operatorSql,
        operatorParams
      );
      let operatorDbId = operatorResult.insertId;

      if (!operatorDbId) {
        operatorDbId = this.operatorDbIdMap.get(operatorId);
        if (!operatorDbId) {
          const existing = await this.getOperatorDbIdByExternalId(operatorId);
          operatorDbId = existing;
        }
      }

      if (!operatorDbId) {
        this.logger.warn(`无法获取运营商 ${operatorId} 的数据库ID`);
        return null;
      }

      this.operatorDbIdMap.set(operatorId, operatorDbId);
      this.seenOperatorExternalIds.add(operatorId);
      this.processedOperatorIds.add(operatorId);

      if (image?.url) {
        this.addImageToDownloadQueue(image.url, 'operators');
      }

      this.logger.info(`运营商 ${title} 数据同步完成（ID: ${operatorId}）`);

      return operatorDbId;
    } catch (error) {
      this.errorStats.operatorErrors++;
      this.handleError('同步运营商数据时发生错误', error, { operatorId: operator.id });
      
      // 即使处理失败，如果记录在数据库中已存在，也应该标记为已看到，避免误标记为失效
      try {
        const existing = await this.getOperatorDbIdByExternalId(operator.id);
        if (existing) {
          this.seenOperatorExternalIds.add(operator.id);
          this.operatorDbIdMap.set(operator.id, existing);
        }
      } catch (checkError) {
        // 忽略检查错误，避免掩盖原始错误
      }
      
      return null;
    }
  }

  async getOperatorDbIdByExternalId(operatorId) {
    const rows = await this.executeQueryWithDeadlockRetry(
      'SELECT id FROM operators WHERE operator_id = ? LIMIT 1',
      [operatorId]
    );
    return rows && rows[0] ? rows[0].id : null;
  }

  async upsertPackageRecord(packageItem, operatorDbId) {
    let packageId = null;
    try {
      if (!packageItem || packageItem.id === undefined || packageItem.id === null) {
        return null;
      }

      const {
        id,
        type,
        price,
        amount,
        day,
        is_unlimited,
        title,
        short_info,
        qr_installation,
        manual_installation,
        is_fair_usage_policy,
        fair_usage_policy,
        data,
        voice,
        text,
        net_price,
        prices
      } = packageItem;

      packageId = String(id);
      if (this.processedPackageIds.has(packageId)) {
        this.seenPackageExternalIds.add(packageId);
        return this.packageDbIdMap.get(packageId) || await this.getPackageDbIdByPackageId(packageId);
      }

      const lastSyncedAt = this.currentSyncTimestamp || new Date();

      const { discountRate, discountedPrice } = await this.discountService.calculateDiscount(
        packageId,
        price,
        net_price
      );

      const packageSql = `
        INSERT INTO packages (
          package_id, operator_id, type, price, amount, day, is_unlimited,
          title, short_info, qr_installation, manual_installation,
          is_fair_usage_policy, fair_usage_policy, data, voice, text, net_price,
          discount_rate, discounted_price, is_active, last_synced_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          operator_id = VALUES(operator_id),
          type = VALUES(type),
          price = VALUES(price),
          amount = VALUES(amount),
          day = VALUES(day),
          is_unlimited = VALUES(is_unlimited),
          title = VALUES(title),
          short_info = VALUES(short_info),
          qr_installation = VALUES(qr_installation),
          manual_installation = VALUES(manual_installation),
          is_fair_usage_policy = VALUES(is_fair_usage_policy),
          fair_usage_policy = VALUES(fair_usage_policy),
          data = VALUES(data),
          voice = VALUES(voice),
          text = VALUES(text),
          net_price = VALUES(net_price),
          discount_rate = VALUES(discount_rate),
          discounted_price = VALUES(discounted_price),
          is_active = 1,
          last_synced_at = VALUES(last_synced_at),
          updated_at = CURRENT_TIMESTAMP
      `;

      const packageParams = [
        packageId,
        operatorDbId,
        type,
        price,
        amount,
        day,
        is_unlimited ? 1 : 0,
        title,
        short_info,
        qr_installation,
        manual_installation,
        is_fair_usage_policy ? 1 : 0,
        fair_usage_policy,
        data,
        voice,
        text,
        net_price,
        discountRate,
        discountedPrice,
        1,
        lastSyncedAt
      ];

      const packageResult = await this.executeQueryWithDeadlockRetry(
        packageSql,
        packageParams
      );
      let packageDbId = packageResult.insertId;

      if (!packageDbId) {
        const existing = await this.getPackageDbIdByPackageId(packageId);
        packageDbId = existing;
      }

      if (!packageDbId) {
        this.logger.warn(`无法获取套餐 ${packageId} 的数据库ID`);
        return null;
      }

      await this.syncPackagePrices(prices, packageDbId);

      this.packageDbIdMap.set(packageId, packageDbId);
      this.processedPackageIds.add(packageId);
      this.seenPackageExternalIds.add(packageId);

      return packageDbId;
    } catch (error) {
      this.errorStats.packageErrors++;
      const errorPackageId = packageId || (packageItem?.id ? String(packageItem.id) : 'unknown');
      this.handleError('并发处理运营商套餐数据失败', error, { packageId: errorPackageId });
      
      // 即使处理失败，如果记录在数据库中已存在，也应该标记为已看到，避免误标记为失效
      if (errorPackageId && errorPackageId !== 'unknown') {
        try {
          const existing = await this.getPackageDbIdByPackageId(errorPackageId);
          if (existing) {
            this.seenPackageExternalIds.add(errorPackageId);
            this.packageDbIdMap.set(errorPackageId, existing);
          }
        } catch (checkError) {
          // 忽略检查错误，避免掩盖原始错误
        }
      }
      
      return null;
    }
  }

  async getPackageDbIdByPackageId(packageId) {
    const rows = await this.executeQueryWithDeadlockRetry(
      'SELECT id FROM packages WHERE package_id = ? LIMIT 1',
      [packageId]
    );
    return rows && rows[0] ? rows[0].id : null;
  }

  async getExistingOperatorIds() {
    try {
      const rows = await this.executeQueryWithDeadlockRetry(
        'SELECT operator_id FROM operators'
      );
      return rows.map(row => String(row.operator_id));
    } catch (error) {
      this.logger.error('获取现有运营商ID列表失败:', error);
      return [];
    }
  }

  async getExistingPackageIds() {
    try {
      const rows = await this.executeQueryWithDeadlockRetry(
        'SELECT package_id FROM packages'
      );
      return rows.map(row => String(row.package_id));
    } catch (error) {
      this.logger.error('获取现有套餐ID列表失败:', error);
      return [];
    }
  }

  async deactivateStaleOperators() {
    const existing = this.existingOperatorIds || [];
    if (existing.length === 0) {
      return;
    }
    if (this.seenOperatorExternalIds.size === 0) {
      this.logger.warn('本次同步没有成功解析任何运营商，跳过失效标记以防误操作');
      return;
    }

    const staleOperatorIds = existing.filter(id => !this.seenOperatorExternalIds.has(id));
    if (staleOperatorIds.length === 0) {
      return;
    }

    const chunks = this.chunkArray(staleOperatorIds, 200);
    for (const chunk of chunks) {
      const placeholders = chunk.map(() => '?').join(',');
      const sql = `UPDATE operators SET is_active = 0 WHERE operator_id IN (${placeholders})`;
      await this.executeQueryWithDeadlockRetry(sql, chunk);
    }

    this.logger.info(`已标记 ${staleOperatorIds.length} 个运营商为失效状态`);
  }

  async deactivateStalePackages() {
    const existing = this.existingPackageIds || [];
    if (existing.length === 0) {
      return;
    }
    if (this.seenPackageExternalIds.size === 0) {
      this.logger.warn('本次同步没有成功解析任何套餐，跳过套餐失效标记以防误操作');
      return;
    }

    const stalePackageIds = existing.filter(id => !this.seenPackageExternalIds.has(id));
    if (stalePackageIds.length === 0) {
      return;
    }

    const chunks = this.chunkArray(stalePackageIds, 200);
    for (const chunk of chunks) {
      const placeholders = chunk.map(() => '?').join(',');
      const sql = `UPDATE packages SET is_active = 0 WHERE package_id IN (${placeholders})`;
      await this.executeQueryWithDeadlockRetry(sql, chunk);
    }

    this.logger.info(`已标记 ${stalePackageIds.length} 个套餐为失效状态`);
  }

  chunkArray(array, size) {
    const result = [];
    for (let i = 0; i < array.length; i += size) {
      result.push(array.slice(i, i + size));
    }
    return result;
  }

  async runWithConcurrency(items, worker, options = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      return;
    }

    const { concurrency = 5, onError } = options;
    const limit = Math.max(1, Number(concurrency) || 1);
    const workerCount = Math.min(limit, items.length);
    let currentIndex = 0;

    const workers = Array.from({ length: workerCount }, async () => {
      while (true) {
        if (this.hasCriticalError) {
          return;
        }

        const itemIndex = currentIndex++;
        if (itemIndex >= items.length) {
          return;
        }

        const item = items[itemIndex];

        try {
          await worker(item, itemIndex);
        } catch (error) {
          if (typeof onError === 'function') {
            await onError(error, item, itemIndex);
          } else {
            throw error;
          }
        }
      }
    });

    await Promise.allSettled(workers);
  }

  async deleteByIds(tableName, ids) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return;
    }

    const allowedTables = new Set(['coverages', 'networks', 'coverage_countries']);
    if (!allowedTables.has(tableName)) {
      throw new Error(`不允许删除表 ${tableName}`);
    }

    const chunks = this.chunkArray(ids, 200);
    const queries = [];
    for (const chunk of chunks) {
      const placeholders = chunk.map(() => '?').join(',');
      queries.push({
        sql: `DELETE FROM ${tableName} WHERE id IN (${placeholders})`,
        params: chunk
      });
    }

    if (queries.length > 0) {
      await executeTransaction(queries);
    }
  }

  /**
   * 执行带死锁重试的数据库查询
   * @param {Function} queryFn - 执行查询的函数
   * @param {number} maxRetries - 最大重试次数，默认5次
   * @param {number} baseRetryDelay - 基础重试延迟（毫秒），默认200ms
   * @returns {Promise} 查询结果
   */
  async executeQueryWithDeadlockRetry(queryOrFn, params = null, maxRetries = 5, baseRetryDelay = 200) {
    // 如果第一个参数是函数，使用旧的调用方式
    let queryFn;
    if (typeof queryOrFn === 'function') {
      queryFn = queryOrFn;
    } else if (typeof queryOrFn === 'string') {
      // 如果第一个参数是字符串，使用新的调用方式
      queryFn = () => executeQuery(queryOrFn, params);
    } else {
      throw new Error('executeQueryWithDeadlockRetry: 第一个参数必须是函数或字符串');
    }

    let lastError;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await queryFn();
      } catch (error) {
        // 检查是否是死锁错误
        const isDeadlock = error?.code === 'ER_LOCK_DEADLOCK' || 
                          error?.errno === 1213 ||
                          (error?.message && error.message.includes('Deadlock'));
        
        // 检查是否是连接重置错误
        const isConnectionReset = error?.code === 'ECONNRESET' ||
                                 error?.errno === -4077 ||
                                 (error?.message && error.message.includes('ECONNRESET'));
        
        if ((isDeadlock || isConnectionReset) && attempt < maxRetries - 1) {
          // 指数退避 + 随机抖动，避免多个任务同时重试
          const exponentialDelay = baseRetryDelay * Math.pow(2, attempt);
          const jitter = Math.random() * 100; // 0-100ms 随机抖动
          const delay = Math.floor(exponentialDelay + jitter);
          
          const errorType = isDeadlock ? '死锁' : '连接重置';
          this.logger.warn(`检测到${errorType}，${delay}ms 后重试 (${attempt + 1}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          lastError = error;
          continue;
        }
        
        // 不是可重试的错误，或者已达到最大重试次数，直接抛出
        throw error;
      }
    }
    throw lastError;
  }

  handleError(message, error, context = {}, isCritical = false) {
    const errorInfo = {
      message,
      error: error?.message || String(error),
      stack: error?.stack,
      context,
      timestamp: new Date().toISOString()
    };
    this.logger.error(message, errorInfo);
    
    if (this.errorStats.totalErrors === undefined) {
      this.errorStats.totalErrors = 0;
    }
    this.errorStats.totalErrors++;

    if (isCritical) {
      this.hasCriticalError = true;
      this.criticalErrors.push(errorInfo);
    }
  }

  checkCriticalErrors() {
    if (this.hasCriticalError) {
      const errorMessage = `同步过程中发生严重错误，已中断同步。错误数量: ${this.criticalErrors.length}`;
      this.logger.error(errorMessage, { criticalErrors: this.criticalErrors });
      throw new Error(errorMessage);
    }
  }

  async syncPackagePrices(prices, packageId) {
    try {
      if (!prices || typeof prices !== 'object' || Object.keys(prices).length === 0) {
        return;
      }

      if (!packageId) {
        this.logger.warn('syncPackagePrices: packageId 未定义');
        return;
      }

      const existingRows = await this.executeQueryWithDeadlockRetry(
        'SELECT currency, price_type, amount FROM package_prices WHERE package_id = ?',
        [packageId]
      );
      const existingMap = new Map(
        existingRows.map(row => [`${row.currency}__${row.price_type}`, parseFloat(row.amount)])
      );
      const seenKeys = new Set();
      const toUpsert = [];

      // 收集需要插入/更新的价格数据
      const collectPrices = (priceObj, priceType) => {
        if (priceObj && typeof priceObj === 'object') {
          for (const [currency, amount] of Object.entries(priceObj)) {
            if (currency === undefined || currency === null || amount === undefined || amount === null) {
              continue;
            }
            const key = `${currency}__${priceType}`;
            const amountNum = parseFloat(amount);
            seenKeys.add(key);
            
            const existingAmount = existingMap.get(key);
            if (existingAmount === undefined || existingAmount !== amountNum) {
              toUpsert.push([packageId, currency, priceType, amountNum]);
            }
          }
        }
      };

      const { net_price, recommended_retail_price } = prices;
      collectPrices(net_price, 'net_price');
      collectPrices(recommended_retail_price, 'recommended_retail_price');

      // 批量插入/更新价格数据
      if (toUpsert.length > 0) {
        const chunks = this.chunkArray(toUpsert, 50);
        for (const chunk of chunks) {
          const values = chunk.map(() => '(?, ?, ?, ?)').join(', ');
          const params = chunk.flat();
          const batchUpsertSql = `
            INSERT INTO package_prices (package_id, currency, price_type, amount)
            VALUES ${values}
            ON DUPLICATE KEY UPDATE
              amount = VALUES(amount)
          `;
          await this.executeQueryWithDeadlockRetry(batchUpsertSql, params);
        }
      }

      // 删除不再存在的价格
      const keysToDelete = Array.from(existingMap.keys()).filter(key => !seenKeys.has(key));
      if (keysToDelete.length > 0) {
        const chunks = this.chunkArray(keysToDelete, 50);
        const deleteQueries = [];
        for (const chunk of chunks) {
          const conditions = chunk.map(() => '(currency = ? AND price_type = ?)').join(' OR ');
          const params = [packageId];
          for (const key of chunk) {
            const [currency, priceType] = key.split('__');
            params.push(currency, priceType);
          }
          deleteQueries.push({
            sql: `DELETE FROM package_prices WHERE package_id = ? AND (${conditions})`,
            params
          });
        }
        if (deleteQueries.length > 0) {
          await executeTransaction(deleteQueries);
        }
      }
    } catch (error) {
      this.errorStats.priceErrors++;
      const errorPackageId = packageId || 'unknown';
      this.handleError('同步套餐价格数据时发生错误', error, { packageId: errorPackageId });
      throw error;
    }
  }

  /**
   * 同步覆盖范围数据（含网络）
   */
  async syncCoverages(operatorId, coverages) {
    try {
      const normalizedCoverages = Array.isArray(coverages) ? coverages : [];
      
      // 去重：按 code 去重，保留第一个
      const uniqueCoveragesMap = new Map();
      for (const coverage of normalizedCoverages) {
        const code = coverage?.code;
        if (code && !uniqueCoveragesMap.has(code)) {
          uniqueCoveragesMap.set(code, coverage);
        }
      }
      const uniqueCoverages = Array.from(uniqueCoveragesMap.values());
      
      // 排序：按 code 排序，确保一致的锁获取顺序，避免死锁
      uniqueCoverages.sort((a, b) => {
        const codeA = a?.code || '';
        const codeB = b?.code || '';
        return codeA.localeCompare(codeB);
      });
      
      const existingRows = await this.executeQueryWithDeadlockRetry(
        'SELECT id, code FROM coverages WHERE operator_id = ?',
        [operatorId]
      );
      const seenCoverageIds = new Set();

      await this.runWithConcurrency(
        uniqueCoverages,
        async coverage => {
          const coverageId = await this.upsertCoverageRecord(coverage, operatorId);
          if (!coverageId) {
            return;
          }

          seenCoverageIds.add(coverageId);
          const networks = Array.isArray(coverage.networks) ? coverage.networks : [];
          await this.syncNetworksForCoverage(coverageId, networks);
        },
        {
          concurrency: this.coverageConcurrency,
          onError: (error, coverage) => {
            this.errorStats.coverageErrors++;
            this.handleError(`并发同步运营商(${operatorId})覆盖范围失败`, error, {
              operatorId,
              coverageCode: coverage?.code
            });
          }
        }
      );

      const staleIds = existingRows
        .filter(row => !seenCoverageIds.has(row.id))
        .map(row => row.id);
      if (staleIds.length > 0) {
        await this.deleteByIds('coverages', staleIds);
      }
    } catch (error) {
      this.errorStats.coverageErrors++;
      this.handleError(`同步运营商(${operatorId})覆盖范围失败`, error, { operatorId });
    }
  }

  async upsertCoverageRecord(coverage, operatorId) {
    try {
      const { name, code } = coverage || {};
      if (!code) {
        this.logger.warn(`运营商(${operatorId})覆盖范围缺少code，跳过同步`);
        return null;
      }

      const coverageSql = `
        INSERT INTO coverages (operator_id, name, code)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
          name = VALUES(name)
      `;

      // 使用死锁重试机制执行插入操作
      const result = await this.executeQueryWithDeadlockRetry(
        () => executeQuery(coverageSql, [operatorId, name, code])
      );
      
      if (result.insertId) {
        return result.insertId;
      }

      // 使用死锁重试机制执行查询操作
      const rows = await this.executeQueryWithDeadlockRetry(
        () => executeQuery(
          'SELECT id FROM coverages WHERE operator_id = ? AND code = ? LIMIT 1',
          [operatorId, code]
        )
      );
      return rows && rows[0] ? rows[0].id : null;
    } catch (error) {
      this.errorStats.coverageErrors++;
      this.handleError('UPSERT覆盖范围数据时发生错误', error, { operatorId, code: coverage?.code });
      return null;
    }
  }

  async syncNetworksForCoverage(coverageId, networks) {
    try {
      const normalizedNetworks = Array.isArray(networks) ? networks : [];
      
      // 去重：按 name 去重，保留第一个
      const uniqueNetworksMap = new Map();
      for (const network of normalizedNetworks) {
        const name = network?.name;
        if (name && !uniqueNetworksMap.has(name)) {
          uniqueNetworksMap.set(name, network);
        }
      }
      const uniqueNetworks = Array.from(uniqueNetworksMap.values());
      
      // 排序：按 name 排序，确保一致的锁获取顺序，避免死锁
      uniqueNetworks.sort((a, b) => {
        const nameA = a?.name || '';
        const nameB = b?.name || '';
        return nameA.localeCompare(nameB);
      });
      
      const existingRows = await this.executeQueryWithDeadlockRetry(
        'SELECT id, name FROM networks WHERE coverage_id = ?',
        [coverageId]
      );
      const existingNameMap = new Map(existingRows.map(row => [row.name, row.id]));
      const seenIds = new Set();

      await this.runWithConcurrency(
        uniqueNetworks,
        async network => {
          const { name, types } = network || {};
          if (!name) {
            return;
          }

          const networkSql = `
            INSERT INTO networks (coverage_id, name, types)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE
              types = VALUES(types)
          `;

          // 使用死锁重试机制执行插入操作
          const result = await this.executeQueryWithDeadlockRetry(
            () => executeQuery(networkSql, [
              coverageId,
              name,
              JSON.stringify(types ?? null)
            ])
          );

          if (result.insertId) {
            seenIds.add(result.insertId);
            existingNameMap.set(name, result.insertId);
            return;
          }

          if (existingNameMap.has(name)) {
            seenIds.add(existingNameMap.get(name));
            return;
          }

          // 使用死锁重试机制执行查询操作
          const rows = await this.executeQueryWithDeadlockRetry(
            () => executeQuery(
              'SELECT id FROM networks WHERE coverage_id = ? AND name = ? LIMIT 1',
              [coverageId, name]
            )
          );
          if (rows && rows[0]) {
            seenIds.add(rows[0].id);
            existingNameMap.set(name, rows[0].id);
          }
        },
        {
          concurrency: this.networkConcurrency,
          onError: (error, network) => {
            this.errorStats.networkErrors++;
            this.handleError(`并发同步覆盖范围(${coverageId})网络失败`, error, {
              coverageId,
              networkName: network?.name
            });
          }
        }
      );

      const staleIds = existingRows
        .filter(row => !seenIds.has(row.id))
        .map(row => row.id);
      if (staleIds.length > 0 || (uniqueNetworks.length === 0 && existingRows.length > 0)) {
        const idsToDelete = uniqueNetworks.length === 0 ? existingRows.map(row => row.id) : staleIds;
        await this.deleteByIds('networks', idsToDelete);
      }
    } catch (error) {
      this.errorStats.networkErrors++;
      this.handleError(`同步覆盖范围(${coverageId})网络数据失败`, error, { coverageId });
    }
  }

  /**
   * 同步覆盖国家数据
   */
  async syncCoverageCountries(operatorId, countries) {
    try {
      const normalizedCountries = Array.isArray(countries) ? countries : [];
      
      // 去重：按 country_code 去重，保留第一个
      const uniqueCountriesMap = new Map();
      for (const country of normalizedCountries) {
        const code = country?.country_code;
        if (code && !uniqueCountriesMap.has(code)) {
          uniqueCountriesMap.set(code, country);
        }
      }
      const uniqueCountries = Array.from(uniqueCountriesMap.values());
      
      // 排序：按 country_code 排序，确保一致的锁获取顺序，避免死锁
      uniqueCountries.sort((a, b) => {
        const codeA = a?.country_code || '';
        const codeB = b?.country_code || '';
        return codeA.localeCompare(codeB);
      });
      
      const existingRows = await this.executeQueryWithDeadlockRetry(
        'SELECT id, country_code FROM coverage_countries WHERE operator_id = ?',
        [operatorId]
      );
      const seenCodes = new Set();

      const countrySql = `
        INSERT INTO coverage_countries (operator_id, country_code, title, image_url, image_width, image_height)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          title = VALUES(title),
          image_url = VALUES(image_url),
          image_width = VALUES(image_width),
          image_height = VALUES(image_height)
      `;

      await this.runWithConcurrency(
        uniqueCountries,
        async country => {
          const { country_code, title, image } = country || {};
          if (!country_code) {
            return;
          }

          const imageFileName = image?.url ? path.basename(image.url) : null;
          // 使用死锁重试机制执行插入操作
          await this.executeQueryWithDeadlockRetry(
            () => executeQuery(countrySql, [
              operatorId,
              country_code,
              title,
              imageFileName,
              image?.width,
              image?.height
            ])
          );
          seenCodes.add(country_code);

          if (image?.url) {
            this.addImageToDownloadQueue(image.url, 'operators');
          }
        },
        {
          concurrency: this.coverageCountryConcurrency,
          onError: (error, country) => {
            this.errorStats.countryErrors++;
            this.handleError(`并发同步运营商(${operatorId})覆盖国家失败`, error, {
              operatorId,
              countryCode: country?.country_code
            });
          }
        }
      );

      const staleIds = existingRows
        .filter(row => !seenCodes.has(row.country_code))
        .map(row => row.id);
      if (staleIds.length > 0 || normalizedCountries.length === 0) {
        const idsToDelete = normalizedCountries.length === 0 ? existingRows.map(row => row.id) : staleIds;
        await this.deleteByIds('coverage_countries', idsToDelete);
      }
    } catch (error) {
      this.errorStats.countryErrors++;
      this.handleError(`同步运营商(${operatorId})覆盖国家数据失败`, error, { operatorId });
    }
  }

  /**
   * 添加图片到下载队列
   * @param {string} imageUrl - 图片URL
   * @param {string} subDir - 子目录
   */
  addImageToDownloadQueue(imageUrl, subDir) {
    if (!imageUrl) return;

    // 提取图片文件名
    const fileName = path.basename(imageUrl);
    if (!fileName) return;

    this.imageDownloadQueue.push({
      url: imageUrl,
      fileName: fileName,
      subDir: subDir
    });
  }

  /**
   * 开始异步下载图片
   */
  async startImageDownload() {
    if (this.isDownloadingImages || this.imageDownloadQueue.length === 0) {
      return;
    }

    this.isDownloadingImages = true;
    this.logger.info(`开始下载 ${this.imageDownloadQueue.length} 张图片...`);

    const downloadDir = path.join(__dirname, '../../public/image', 'operators');
    try {
      await fsPromises.mkdir(downloadDir, { recursive: true });
    } catch (error) {
      this.logger.error('创建下载目录失败:', error);
    }

    // 并发下载图片（限制并发数为5）
    const concurrency = 5;
    const chunks = [];
    for (let i = 0; i < this.imageDownloadQueue.length; i += concurrency) {
      chunks.push(this.imageDownloadQueue.slice(i, i + concurrency));
    }

    let successCount = 0;
    let failCount = 0;
    const failedItems = [];

    for (const chunk of chunks) {
      const results = await Promise.allSettled(chunk.map(item => this.downloadImage(item)));
      
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          successCount++;
        } else {
          failCount++;
          const item = chunk[index];
          failedItems.push(item);
          this.logger.error(`图片下载失败: ${item.fileName}, 错误: ${result.reason?.message || result.reason}`);
        }
      });
    }

    if (failedItems.length > 0) {
      this.logger.info(`开始重试下载 ${failedItems.length} 张失败的图片...`);
      const retryResults = await this.retryFailedImages(failedItems, 3);
      successCount += retryResults.success;
      failCount = retryResults.failed;
    }

    this.imageDownloadQueue = [];
    this.isDownloadingImages = false;
    this.logger.info(`图片下载完成: 成功 ${successCount} 张, 失败 ${failCount} 张`);
  }

  async retryFailedImages(failedItems, maxRetries = 3) {
    const retryQueue = [...failedItems];
    let retryCount = 0;
    let totalSuccess = 0;

    while (retryQueue.length > 0 && retryCount < maxRetries) {
      retryCount++;
      this.logger.info(`第 ${retryCount} 次重试，剩余 ${retryQueue.length} 张图片`);

      const concurrency = 5;
      const chunks = [];
      for (let i = 0; i < retryQueue.length; i += concurrency) {
        chunks.push(retryQueue.slice(i, i + concurrency));
      }

      const stillFailed = [];
      for (const chunk of chunks) {
        const results = await Promise.allSettled(
          chunk.map(item => this.downloadImage(item))
        );

        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            totalSuccess++;
          } else {
            stillFailed.push(chunk[index]);
          }
        });
      }

      retryQueue.length = 0;
      retryQueue.push(...stillFailed);

      if (retryQueue.length === 0) {
        this.logger.info(`重试成功，所有图片已下载完成`);
        break;
      }
    }

    if (retryQueue.length > 0) {
      this.logger.error(`重试 ${maxRetries} 次后仍有 ${retryQueue.length} 张图片下载失败`);
      retryQueue.forEach(item => {
        this.logger.error(`最终失败: ${item.fileName}`);
      });
    }

    return { success: totalSuccess, failed: retryQueue.length };
  }

  /**
   * 下载单个图片
   * @param {Object} item - 下载项
   */
  async downloadImage(item) {
    try {
      const { url, fileName, subDir } = item;
      const downloadDir = path.join(__dirname, '../../public/image', subDir);
      const filePath = path.join(downloadDir, fileName);

      // 检查文件是否已存在
      try {
        await fsPromises.access(filePath);
        return;
      } catch (error) {
        // 文件不存在，继续下载
      }

      return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https:') ? https : http;
        
        const request = protocol.get(url, (response) => {
          if (response.statusCode !== 200) {
            // 对于非200状态码，记录详细信息但继续处理
            reject(new Error(`下载失败，状态码: ${response.statusCode}, URL: ${url}`));
            return;
          }

          const fileStream = fs.createWriteStream(filePath);

          fileStream.on('finish', () => {
            fileStream.close();
            resolve();
          });

          fileStream.on('error', (error) => {
            fs.unlink(filePath, () => {}); // 删除不完整的文件
            reject(new Error(`文件写入失败: ${error.message}`));
          });

          response.on('error', (error) => {
            fs.unlink(filePath, () => {}); // 删除不完整的文件
            reject(new Error(`响应流错误: ${error.message}`));
          });

          response.pipe(fileStream);
        });

        request.on('error', (error) => {
          reject(new Error(`请求失败: ${error.message}, URL: ${url}`));
        });

        request.setTimeout(30000, () => {
          request.destroy();
          reject(new Error(`下载超时: ${fileName}`));
        });
      });
    } catch (error) {
      // 这里不应该到达，因为所有错误都应该在Promise中处理
      // 但为了安全起见，仍然捕获并重新抛出
      throw new Error(`下载图片异常 ${item.fileName}: ${error.message}`);
    }
  }

  /**
   * 从数据库中获取所有唯一价格
   * @returns {Array} 唯一价格数组，按价格排序
   */
  async getUniquePricesFromDatabase() {
    try {
      const query = 'SELECT DISTINCT COALESCE(discounted_price, price) as price FROM packages WHERE (discounted_price IS NOT NULL OR price IS NOT NULL) AND is_active = 1 ORDER BY COALESCE(discounted_price, price)';
      const result = await this.executeQueryWithDeadlockRetry(query);
      return result.map(row => parseFloat(row.price));
    } catch (error) {
      this.logger.error('从数据库获取唯一价格失败:', error);
      return [];
    }
  }

  /**
   * 从套餐数据中提取所有唯一价格
   * @param {Array} packages - 套餐数据数组
   * @returns {Array} 唯一价格数组，按价格排序
   */
  extractUniquePricesFromPackages(packages) {
    const priceSet = new Set();
    
    packages.forEach(packageData => {
      if (packageData.operators && Array.isArray(packageData.operators)) {
        packageData.operators.forEach(operator => {
          if (operator.packages && Array.isArray(operator.packages)) {
            operator.packages.forEach(pkg => {
              if (pkg.price !== null && pkg.price !== undefined) {
                priceSet.add(parseFloat(pkg.price));
              }
            });
          }
        });
      }
    });
    
    return Array.from(priceSet).sort((a, b) => a - b);
  }

  /*
   * 以下价格统计与邮件通知逻辑暂时停用，保留代码以备后续按需恢复
   *
   * async comparePricesAndNotify(pricesBefore, pricesAfter) { ... }
   * generatePriceChangeEmailHtml(...) { ... }
   */
}

module.exports = PackageSyncService; 