const { executeQuery } = require('../config/database');
const { setCache, getCache } = require('../redis/RedisCache');
const { getLogger } = require('../config/logger');

const REDIS_KEY_PREFIX_COUNTRIES = 'operator:countries:';
const REDIS_KEY_PREFIX_COVERAGES = 'operator:coverages:';
const CACHE_TTL = 86400 / 20;

class OperatorCacheService {
  constructor() {
    this.logger = getLogger('operator-cache-service');
  }

  isGlobalOrRegional(citySlug) {
    if (citySlug === 'world') {
      return true;
    }
    if (citySlug && (citySlug.includes('europe') || citySlug.includes('asia') || citySlug.includes('africa') || citySlug.includes('america') || citySlug.includes('oceania'))) {
      return true;
    }
    return false;
  }

  async syncOperatorDataToRedis() {
    try {
      this.logger.info('开始同步运营商 countries 和 coverages 数据到 Redis...');

      const operators = await executeQuery(
        'SELECT id, city_slug FROM operators WHERE is_active = 1'
      );

      let syncedCount = 0;
      let skippedCount = 0;

      for (const operator of operators) {
        const { id, city_slug } = operator;

        if (!this.isGlobalOrRegional(city_slug)) {
          skippedCount++;
          continue;
        }

        try {
          const [countries, coverages] = await Promise.all([
            executeQuery(
              'SELECT country_code, title, image_url, image_width, image_height FROM coverage_countries WHERE operator_id = ?',
              [id]
            ),
            executeQuery(
              'SELECT id, name, code FROM coverages WHERE operator_id = ?',
              [id]
            )
          ]);

          const countriesKey = `${REDIS_KEY_PREFIX_COUNTRIES}${id}`;
          const coveragesKey = `${REDIS_KEY_PREFIX_COVERAGES}${id}`;

          await Promise.all([
            setCache(countriesKey, countries, CACHE_TTL),
            setCache(coveragesKey, coverages, CACHE_TTL)
          ]);

          syncedCount++;
        } catch (error) {
          this.logger.error(`同步运营商 ${id} 数据到 Redis 失败:`, error);
        }
      }

      this.logger.info(`同步完成: 已同步 ${syncedCount} 个运营商，跳过 ${skippedCount} 个本地运营商`);
      return { success: true, syncedCount, skippedCount };
    } catch (error) {
      this.logger.error('同步运营商数据到 Redis 失败:', error);
      return { success: false, error: error.message };
    }
  }

  async getCountriesFromCache(operatorId) {
    try {
      const key = `${REDIS_KEY_PREFIX_COUNTRIES}${operatorId}`;
      const cached = await getCache(key);
      if (cached) {
        return cached;
      }
      return null;
    } catch (error) {
      this.logger.error(`从 Redis 获取运营商 ${operatorId} 的 countries 失败:`, error);
      return null;
    }
  }

  async getCoveragesFromCache(operatorId) {
    try {
      const key = `${REDIS_KEY_PREFIX_COVERAGES}${operatorId}`;
      const cached = await getCache(key);
      if (cached) {
        return cached;
      }
      return null;
    } catch (error) {
      this.logger.error(`从 Redis 获取运营商 ${operatorId} 的 coverages 失败:`, error);
      return null;
    }
  }
}

module.exports = OperatorCacheService;

