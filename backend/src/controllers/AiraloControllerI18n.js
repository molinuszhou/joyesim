const { airalo, API_REQUEST_URL, API_ENDPOINTS, Cached } = require('../config/airalo');
const Joi = require('joi');
const HttpClient = require('../../utils/httpClient');
const OrderServiceImpl = require('../servicesimpl/OrderServiceImpl');
const { executeQuery } = require('../config/database');
const DeviceServiceImpl = require('../servicesimpl/DeviceServiceImpl');
const { getLogger } = require('../config/logger');

// 验证schema
const esimOrderSchema = Joi.object({
  packageId: Joi.string().required(),
  quantity: Joi.number().required(),
  description: Joi.string().optional(),
  webhookUrl: Joi.string().optional(),
});

const createOrderSchema = Joi.object({
  userId: Joi.number().required(),
  packageId: Joi.string().required(),
  quantity: Joi.number().integer().min(1).default(1),
  description: Joi.string().optional(),
  orderId: Joi.number().optional(),
});

const packageSchema = Joi.object({
  country_code: Joi.string().optional(),
  region_code: Joi.string().optional(),
  flat: Joi.boolean().optional().default(false),
  limit: Joi.number().optional().default(null),
  page: Joi.number().optional().default(null)
});

const createTopupOrderSchema = Joi.object({
  userId: Joi.number().required(),
  packageId: Joi.string().required(),
  iccid: Joi.string().required(),
  description: Joi.string().optional(),
  topupId: Joi.number().optional(),
});

/**
 * Airalo控制器（国际化版本）
 * 处理Airalo相关的HTTP请求，支持多语言
 */
class AiraloControllerI18n {
  constructor() {
    this.logger = getLogger('airalo-controller');
    this.httpClient = new HttpClient();
    this.orderService = new OrderServiceImpl();
    this.deviceService = new DeviceServiceImpl();
  }

  /**
   * 获取所有套餐
   */
  async getAllPackages(req, res) {
    try {
      this.logger.info('获取所有套餐请求参数:', req.query);
      const { error, value } = packageSchema.validate(req.query);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }
      
      const { flat, limit, page } = value;
      const packages = await airalo.getAllPackages(flat, null, page);

      res.i18nSuccess('get_all_packages_success', packages);
    } catch (error) {
      this.logger.error('获取所有套餐失败:', error);
      res.i18nError('get_all_packages_failed', 500);
    }
  }

  /**
   * 获取本地套餐
   */
  async getLocalPackages(req, res) {
    try {
      const { error, value } = packageSchema.validate(req.query);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }

      const { flat, limit, page } = value;
      const packages = await airalo.getLocalPackages(flat, limit, page);

      res.i18nSuccess('get_local_packages_success', packages);
    } catch (error) {
      this.logger.error('获取本地套餐失败:', error);
      res.i18nError('get_local_packages_failed', 500);
    }
  }

  /**
   * 获取全球套餐
   */
  async getGlobalPackages(req, res) {
    try {
      const { error, value } = packageSchema.validate(req.query);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }

      const { flat, limit, page } = value;
      const packages = await airalo.getGlobalPackages(flat, limit, page);

      res.i18nSuccess('get_global_packages_success', packages);
    } catch (error) {
      this.logger.error('获取全球套餐失败:', error);
      res.i18nError('get_global_packages_failed', 500);
    }
  }

  /**
   * 获取国家套餐
   */
  async getCountryPackages(req, res) {
    try {
      const { error, value } = packageSchema.validate(req.query);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }

      const { country_code, flat, limit, page } = value;
      const packages = await airalo.getCountryPackages(country_code, flat, limit, page);

      res.i18nSuccess('get_country_packages_success', packages);
    } catch (error) {
      this.logger.error('获取国家套餐失败:', error);
      res.i18nError('get_country_packages_failed', 500);
    }
  }

  /**
   * 获取地区套餐
   */
  async getRegionPackages(req, res) {
    try {
      const { error, value } = packageSchema.validate(req.query);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }

      const { region_code, flat, limit, page } = value;
      const packages = await airalo.getRegionPackages(region_code, flat, limit, page);

      res.i18nSuccess('get_region_packages_success', packages);
    } catch (error) {
      this.logger.error('获取地区套餐失败:', error);
      res.i18nError('get_region_packages_failed', 500);
    }
  }

  /**
   * 创建订单（国际化版本）
   */
  async createOrder(req, res) {
    try {
      const { error, value } = createOrderSchema.validate(req.body);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }

      const result = await this.orderService.createOrder(value);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('创建订单失败:', error);
      res.i18nError('create_order_failed', 500);
    }
  }

  /**
   * 获取订单详情
   */
  async getOrder(req, res) {
    try {
      const { orderId } = req.params;
      const result = await this.orderService.getOrderById(orderId);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取订单失败:', error);
      res.i18nError('get_order_failed', 500);
    }
  }

  /**
   * 获取订单列表（管理员）
   */
  async getOrders(req, res) {
    try {
      const { page, limit, status, isArchived, userId } = req.query;
      const options = {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 10,
        status,
        isArchived: isArchived === 'true',
        userId: userId ? parseInt(userId) : undefined
      };

      const result = await this.orderService.getAllOrders(options);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取订单列表失败:', error);
      res.i18nError('get_orders_failed', 500);
    }
  }

  /**
   * 创建充值订单（国际化版本）
   */
  async createTopupOrder(req, res) {
    try {
      const { error, value } = createTopupOrderSchema.validate(req.body);
      if (error) {
        return res.i18nError('parameter_error', 400);
      }

      const result = await this.orderService.createTopupOrder(value);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('创建充值订单失败:', error);
      res.i18nError('create_topup_order_failed', 500);
    }
  }

  /**
   * 验证充值订单并履约
   */
  async verifyTopupOrder(req, res) {
    try {
      const { receipt, topupId } = req.body;
      const result = await this.orderService.verifyAndFulfillTopup(receipt, parseInt(topupId));
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      }
      return res.i18nError(result.message, 400);
    } catch (e) {
      this.logger.error('验证充值订单失败:', e);
      return res.i18nError('verify_topup_failed', 500);
    }
  }

  /**
   * 更新订单状态（支持订单和充值订单）
   */
  async updateOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { status, type = 'sim' } = req.body;
      
      if (!status) {
        return res.i18nError('status_required', 400);
      }

      let result;
      if (type === 'topup') {
        result = await this.orderService.updateTopupStatus(orderId, status);
      } else if (type === 'sim') {
        result = await this.orderService.updateOrderStatus(orderId, status);
      } else {
        return res.i18nError('invalid_type_parameter', 400);
      }
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('更新订单状态失败:', error);
      res.i18nError('update_order_status_failed', 500);
    }
  }

  /**
   * 验证订单并履约
   */
  async verifyOrder(req, res) {
    try {
      const { receipt, orderId } = req.body;
      const result = await this.orderService.verifyAndFulfillOrder(receipt, parseInt(orderId));
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      }
      return res.i18nError(result.message, 400);
    } catch (e) {
      this.logger.error('验证订单失败:', e);
      return res.i18nError('verify_order_failed', 500);
    }
  }

  /**
   * 获取用户订单列表
   */
  async getUserOrders(req, res) {
    try {
      const { userId } = req.params;
      const { page, limit, status, isArchived } = req.query;
      const options = {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 10,
        status,
        isArchived
      };

      const result = await this.orderService.getUserOrders(parseInt(userId), options);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取用户订单失败:', error);
      res.i18nError('get_user_orders_failed', 500);
    }
  }

  /**
   * 根据订单编号获取订单
   */
  async getOrderByCode(req, res) {
    try {
      const { orderCode } = req.params;
      const result = await this.orderService.getOrderByCode(orderCode);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('根据订单号获取订单失败:', error);
      res.i18nError('get_order_failed', 500);
    }
  }

  /**
   * 根据用户ID获取订单和充值订单（包含详情）
   */
  async getOrdersByUserId(req, res) {
    try {
      const { userId } = req.params;
      
      // 获取订单列表
      const ordersResult = await this.orderService.getOrdersByUserId(parseInt(userId), {});
      
      // 获取充值订单列表
      const topupsResult = await this.orderService.getUserTopups(parseInt(userId), {});
      
      if (!ordersResult.success) {
        return res.i18nError(ordersResult.message, 400);
      }
      
      if (!topupsResult.success) {
        return res.i18nError(topupsResult.message, 400);
      }

      // 合并订单和充值订单数据，构造相同的数据结构
      const orders = ordersResult.data.map(order => ({
        ...order,
        order_type: 'sim', // 标识为SIM订单类型
        id: order.id,
        user_id: order.user_id,
        status: order.status,
        created_at: order.created_at,
        updated_at: order.updated_at
      }));

      const topups = topupsResult.data.map(topup => ({
        ...topup,
        order_type: 'topup', // 标识为充值订单类型
        id: topup.id,
        user_id: topup.user_id,
        status: topup.status,
        created_at: topup.created_at,
        updated_at: topup.updated_at
      }));

      // 按创建时间排序，最新的在前面
      const allOrders = [...orders, ...topups].sort((a, b) => 
        new Date(b.created_at) - new Date(a.created_at)
      );

      return res.i18nSuccess('get_user_orders_success', allOrders);
    } catch (e) {
      this.logger.error('根据用户ID获取订单失败:', e);
      return res.i18nError('get_user_orders_failed', 500);
    }
  }

  /**
   * 检查用户是否存在订单
   */
  async hasOrdersByUserId(req, res) {
    try {
      const { userId } = req.params;
      
      if (!userId || isNaN(parseInt(userId))) {
        return res.i18nError('invalid_user_id', 400);
      }

      const result = await this.orderService.hasOrdersByUserId(parseInt(userId));

      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 500);
      }
    } catch (error) {
      this.logger.error('检查用户订单失败:', error);
      return res.i18nError('check_user_orders_failed', 500);
    }
  }

  /**
   * 归档订单
   */
  async archiveOrder(req, res) {
    try {
      const { orderId } = req.params;
      const result = await this.orderService.archiveOrder(orderId);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('归档订单失败:', error);
      res.i18nError('archive_order_failed', 500);
    }
  }

  /**
   * 取消归档订单
   */
  async unarchiveOrder(req, res) {
    try {
      const { orderId } = req.params;
      const result = await this.orderService.unarchiveOrder(orderId);
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('取消归档订单失败:', error);
      res.i18nError('unarchive_order_failed', 500);
    }
  }

  /**
   * 删除订单（支持订单和充值订单）
   */
  async deleteOrder(req, res) {
    try {
      const { orderId } = req.params;
      const { type = 'sim' } = req.query;
      
      let result;
      if (type === 'topup') {
        result = await this.orderService.deleteTopup(orderId);
      } else if (type === 'sim') {
        result = await this.orderService.deleteOrder(orderId);
      } else {
        return res.i18nError('invalid_type_parameter', 400);
      }
      
      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('删除订单失败:', error);
      res.i18nError('delete_order_failed', 500);
    }
  }

  /**
   * 获取SIM套餐
   */
  async getSimPackages(req, res) {
    try {
      const { simId } = req.params;
      const packages = await airalo.getSimPackages(simId);

      res.i18nSuccess('get_sim_packages_success', packages);
    } catch (error) {
      this.logger.error('获取SIM卡套餐失败:', error);
      res.i18nError('get_sim_packages_failed', 500);
    }
  }

  /**
   * 获取SIM充值
   */
  async getSimTopups(req, res) {
    try {
      const { simId } = req.params;
      const topups = await airalo.getSimTopups(simId);

      res.i18nSuccess('get_sim_topups_success', topups);
    } catch (error) {
      this.logger.error('获取SIM卡充值记录失败:', error);
      res.i18nError('get_sim_topups_failed', 500);
    }
  }

  /**
   * 获取SIM使用情况
   */
  async getSimUsage(req, res) {
    try {
      const { simId } = req.params;
      const usage = await airalo.getSimUsage(simId);

      res.i18nSuccess('get_sim_usage_success', usage);
    } catch (error) {
      this.logger.error('获取SIM卡使用情况失败:', error);
      res.i18nError('get_sim_usage_failed', 500);
    }
  }

  /**
   * 根据ICCID获取SIM使用情况
   * 优先从数据库查询，如果找不到记录则调用API并保存到数据库
   */
  async getSimUsageByIccid(req, res) {
    try {
      const { iccid } = req.params;
      
      // 首先从数据库查询套餐历史记录
      this.logger.info(`查询SIM卡 ${iccid} 的套餐历史记录...`);
      const dbQuery = `
        SELECT 
          history_airalo_id as id,
          status,
          remaining,
          total,
          activated_at,
          expired_at,
          finished_at,
          package_id,
          package_type,
          package_price,
          package_net_price,
          package_amount,
          package_day,
          package_is_unlimited,
          package_title,
          package_data,
          package_short_info,
          sim_iccid,
          created_at,
          updated_at
        FROM package_history 
        WHERE sim_iccid = ? 
        ORDER BY created_at DESC
      `;
      
      const dbRecords = await executeQuery(dbQuery, [iccid]);
      
      if (dbRecords && dbRecords.length > 0) {
        this.logger.info(`从数据库找到 ${dbRecords.length} 条套餐历史记录`);
        
        // 将数据库记录转换为API格式
        const formattedRecords = dbRecords.map(record => ({
          id: record.id,
          status: record.status,
          remaining: record.remaining,
          activated_at: record.activated_at,
          expired_at: record.expired_at,
          finished_at: record.finished_at,
          package: {
            id: record.package_id,
            type: record.package_type,
            price: record.package_price,
            net_price: record.package_net_price,
            amount: record.package_amount,
            day: record.package_day,
            is_unlimited: record.package_is_unlimited === 1,
            title: record.package_title,
            data: record.package_data,
            short_info: record.package_short_info
          }
        }));
        
        // 返回数据库查询结果
        res.i18nSuccess('get_sim_usage_success', formattedRecords);
      } else {
        this.logger.info(`数据库中没有找到SIM卡 ${iccid} 的套餐历史记录，调用API获取...`);
        
        // 数据库中没有记录，调用API获取
        const historyResult = await this.getSimPackageHistory(iccid);
        
        if (historyResult.success && historyResult.data) {
          // 保存到数据库
          const saveResult = await this.savePackageHistory(historyResult.data, iccid);
          
          if (saveResult.success) {
            this.logger.info(`SIM卡 ${iccid} 套餐历史记录已保存到数据库: 新增${saveResult.data.inserted}条, 更新${saveResult.data.updated}条`);
          } else {
            this.logger.error(`SIM卡 ${iccid} 套餐历史记录保存失败:`, saveResult.message);
          }
          
          // 返回API获取的结果
          res.i18nSuccess('get_sim_usage_success', historyResult.data);
        } else {
          this.logger.error(`SIM卡 ${iccid} 获取套餐历史记录失败:`, historyResult.message);
          res.i18nError('get_sim_usage_failed', 500);
        }
      }
    } catch (error) {
      this.logger.error('根据ICCID获取SIM使用情况失败:', error);
      res.i18nError('get_sim_usage_failed', 500);
    }
  }

  /**
   * SIM充值（根据套餐）- 已废弃，请使用 /topups 接口创建充值订单
   */
  async simTopup(req, res) {
    try {
      res.i18nError('sim_topup_deprecated_use_topups_endpoint', 400);
    } catch (error) {
      this.logger.error('SIM topup failed:', error);
      res.i18nError('sim_topup_failed', 500);
    }
  }

  /**
   * 获取SIM使用说明
   */
  async getSimInstructions(req, res) {
    try {
      const { simId } = req.params;
      const instructions = await airalo.getSimInstructions(simId);

      res.i18nSuccess('get_sim_instructions_success', instructions);
    } catch (error) {
      this.logger.error('Error fetching SIM instructions:', error);
      res.i18nError('get_sim_instructions_failed', 500);
    }
  }

  /**
   * 根据ICCID与语言获取SIM安装说明
   */
  async getSimInstructionsByIccid(req, res) {
    try {
      const { iccid } = req.params;
      const language = req.headers['accept-language'];
      const instructions = await airalo.getSimInstructions(iccid, language);

      res.i18nSuccess('get_sim_instructions_success', instructions);
    } catch (error) {
      this.logger.error('Error fetching SIM instructions by ICCID:', error);
      res.i18nError('get_sim_instructions_failed', 500);
    }
  }

  /**
   * 获取汇率 
   */
  async getExchangeRates(req, res) {
    try {
      const { date } = req.query;
      const rates = await airalo.getExchangeRates(date);

      res.i18nSuccess('get_exchange_rates_success', rates);
    } catch (error) {
      this.logger.error('Error fetching exchange rates:', error);
      res.i18nError('get_exchange_rates_failed', 500);
    }
  }

  /**
   * 从 Airalo 获取兼容设备精简列表并写入数据库
   */
  async fetchCompatibleDevicesLite(req, res) {
    try {
      const apiUrl = API_REQUEST_URL + API_ENDPOINTS.COMPATIBLE_DEVICES_LITE;
      const { tokenManager } = require('../config/airalo');
      const token = await tokenManager.getToken();

      const apiRes = await HttpClient.get(apiUrl, {
        headers: {
          Authorization: 'Bearer ' + token,
          'Accept': 'application/json'
        }
      });

      const list = (apiRes && apiRes.data && Array.isArray(apiRes.data.data)) ? apiRes.data.data : [];

      // 入库
      let saveResult = { inserted: 0, total: 0 };
      try {
        saveResult = await this.deviceService.saveCompatibleDevices(list);
      } catch (dbErr) {
        this.logger.error('保存兼容设备失败:', dbErr);
      }

      return res.i18nSuccess('fetch_compatible_devices_success', {
        fetched: list.length,
        inserted: saveResult.inserted
      });
    } catch (error) {
      this.logger.error('获取兼容设备失败:', error);
      return res.i18nError('fetch_compatible_devices_failed', 500);
    }
  }

  /**
   * 从数据库获取所有兼容设备列表
   */
  async getCompatibleDevices(req, res) {
    try {
      const rows = await this.deviceService.getAllCompatibleDevices();
      return res.i18nSuccess('get_compatible_devices_success', rows);
    } catch (error) {
      this.logger.error('查询兼容设备失败:', error);
      return res.i18nError('get_compatible_devices_failed', 500);
    }
  }

  /**
   * 获取SIM套餐历史记录
   * @param {string} iccid - SIM卡ICCID
   * @returns {Promise<Object>} 套餐历史记录
   */
  async getSimPackageHistory(iccid) {
    try {
      const apiUrl = API_REQUEST_URL + API_ENDPOINTS.SIMS + '/' + iccid + '/' + API_ENDPOINTS.SIMS_PACKAGES;
      const { tokenManager } = require('../config/airalo');
      const token = await tokenManager.getToken();

      const apiRes = await HttpClient.get(apiUrl, {
        headers: {
          Authorization: 'Bearer ' + token,
          'Accept': 'application/json'
        }
      });

      if (!apiRes || !apiRes.data || !apiRes.data.data) {
        return { success: false, message: 'no_data_returned', data: null };
      }

      return { success: true, message: 'get_sim_package_history_success', data: apiRes.data.data };
    } catch (error) {
      this.logger.error(`获取SIM ${iccid} 套餐历史记录失败:`, error);
      return { success: false, message: 'get_sim_package_history_failed', data: null };
    }
  }

  /**
   * 保存套餐历史记录到数据库
   * @param {Array} packageHistoryData - 套餐历史记录数据
   * @param {string} iccid - SIM卡ICCID
   * @returns {Promise<Object>} 保存结果
   */
  async savePackageHistory(packageHistoryData, iccid) {
    try {
      let inserted = 0;
      let updated = 0;

      for (const historyItem of packageHistoryData) {
        const {
          id: history_airalo_id,
          status,
          remaining,
          activated_at,
          expired_at,
          finished_at,
          package: packageInfo
        } = historyItem;

        if (!packageInfo) continue;

        const {
          id: package_id,
          type: package_type,
          price: package_price,
          net_price: package_net_price,
          amount: package_amount,
          day: package_day,
          is_unlimited: package_is_unlimited,
          title: package_title,
          data: package_data,
          short_info: package_short_info
        } = packageInfo;

        const checkQuery = `
          SELECT id FROM package_history 
          WHERE sim_iccid = ? AND package_id = ?
        `;
        const existingRecord = await executeQuery(checkQuery, [iccid, package_id]);

        if (existingRecord.length > 0) {
          const recordId = existingRecord[0].id;
          const updateQuery = `
            UPDATE package_history SET
              history_airalo_id = ?,
              status = ?, remaining = ?, total = ?, activated_at = ?, expired_at = ?, finished_at = ?,
              package_type = ?, package_price = ?, package_net_price = ?, package_amount = ?,
              package_day = ?, package_is_unlimited = ?, package_title = ?, package_data = ?, package_short_info = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `;
          
          const updateParams = [
            history_airalo_id,
            status, remaining, package_amount, activated_at, expired_at, finished_at,
            package_type, package_price, package_net_price, package_amount,
            package_day, package_is_unlimited ? 1 : 0, package_title, package_data, package_short_info,
            recordId
          ];

          await executeQuery(updateQuery, updateParams);
          updated++;
        } else {
          // 插入新记录
          const insertQuery = `
            INSERT INTO package_history (
              history_airalo_id, status, remaining, total, activated_at, expired_at, finished_at,
              package_id, package_type, package_price, package_net_price, package_amount,
              package_day, package_is_unlimited, package_title, package_data, package_short_info, sim_iccid
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;
          
          const insertParams = [
            history_airalo_id, status, remaining, package_amount, activated_at, expired_at, finished_at,
            package_id, package_type, package_price, package_net_price, package_amount,
            package_day, package_is_unlimited ? 1 : 0, package_title, package_data, package_short_info, iccid
          ];

          await executeQuery(insertQuery, insertParams);
          inserted++;
        }
      }

      return {
        success: true,
        message: 'save_package_history_success',
        data: { inserted, updated, total: packageHistoryData.length }
      };
    } catch (error) {
      this.logger.error('保存套餐历史记录失败:', error);
      return { success: false, message: 'save_package_history_failed', data: null };
    }
  }

  /**
   * 同步所有SIM卡的套餐历史记录
   */
  async syncAllSimPackageHistory() {
    try {
      this.logger.info('开始同步所有SIM卡套餐历史记录...');
      
      // 获取所有有效的ICCID
      const query = 'SELECT DISTINCT iccid FROM sims WHERE iccid IS NOT NULL AND iccid != ""';
      const sims = await executeQuery(query);
      
      if (sims.length === 0) {
        this.logger.warn('没有找到有效的SIM卡ICCID');
        return { success: true, message: 'no_sims_found', data: null };
      }

      let totalProcessed = 0;
      let totalSuccess = 0;
      let totalFailed = 0;

      // 清空缓存
      await Cached.clearCache();

      for (const sim of sims) {
        try {
          totalProcessed++;
          this.logger.info(`处理SIM卡 ${sim.iccid} (${totalProcessed}/${sims.length})`);
          
          const statusQuery = 'SELECT status FROM package_history WHERE sim_iccid = ?';
          const statusResult = await executeQuery(statusQuery, [sim.iccid]);
          const hasActiveOrUnknown = statusResult.some(record => {
            const status = (record.status || '').toUpperCase();
            return status === 'NOT_ACTIVE' ||  status === 'ACTIVE' || status === 'UNKNOWN';
          });
          if (!hasActiveOrUnknown) {
            this.logger.info(`SIM卡 ${sim.iccid} 没有ACTIVE或UNKNOWN状态的套餐历史记录，跳过同步`);
            continue;
          }
          
          // 获取套餐历史记录
          const historyResult = await this.getSimPackageHistory(sim.iccid);
          
          if (historyResult.success && historyResult.data) {
            // 保存到数据库
            const saveResult = await this.savePackageHistory(historyResult.data, sim.iccid);
            
            if (saveResult.success) {
              totalSuccess++;
              this.logger.info(`SIM卡 ${sim.iccid} 套餐历史记录同步成功: 新增${saveResult.data.inserted}条, 更新${saveResult.data.updated}条`);
            } else {
              totalFailed++;
              this.logger.error(`SIM卡 ${sim.iccid} 套餐历史记录保存失败:`, saveResult.message);
            }
          } else {
            totalFailed++;
            this.logger.error(`SIM卡 ${sim.iccid} 获取套餐历史记录失败:`, historyResult.message);
          }

          // 添加延迟避免请求过于频繁
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          totalFailed++;
          this.logger.error(`处理SIM卡 ${sim.iccid} 时发生错误:`, error);
        }
      }

      this.logger.info(`套餐历史记录同步完成: 总计${totalProcessed}个, 成功${totalSuccess}个, 失败${totalFailed}个`);
      
      return {
        success: true,
        message: 'sync_package_history_completed',
        data: { totalProcessed, totalSuccess, totalFailed }
      };
    } catch (error) {
      this.logger.error('同步套餐历史记录失败:', error);
      return { success: false, message: 'sync_package_history_failed', data: null };
    }
  }

  /**
   * 启动定时同步套餐历史记录任务
   */
  startPackageHistorySyncTask() {
    this.logger.info('启动套餐历史记录定时同步任务，每15分钟执行一次');
    
    // 立即执行一次
    this.syncAllSimPackageHistory();
    
    // 设置定时任务，每15分钟执行一次
    setInterval(() => {
      this.syncAllSimPackageHistory();
    }, 15 * 60 * 1000); // 15分钟 = 15 * 60 * 1000毫秒
  }

  /**
   * 手动触发同步套餐历史记录（API接口）
   */
  async manualSyncPackageHistory(req, res) {
    try {
      const result = await this.syncAllSimPackageHistory();
      
      if (result.success) {
        res.i18nSuccess('sync_package_history_success', result.data);
      } else {
        res.i18nError('sync_package_history_failed', 500);
      }
    } catch (error) {
      this.logger.error('手动同步套餐历史记录失败:', error);
      res.i18nError('sync_package_history_failed', 500);
    }
  }
}

module.exports = AiraloControllerI18n; 