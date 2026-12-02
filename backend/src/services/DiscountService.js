const { executeQuery } = require('../config/database');
const { getClient, setCache, getCache } = require('../redis/RedisCache');
const { getLogger } = require('../config/logger');

const REDIS_KEY_PREFIX = 'package_discount:';

class DiscountService {
  constructor() {
    this.logger = getLogger('discount-service');
  }

  async loadDiscountsToRedis() {
    try {
      this.logger.info('Loading package discounts to Redis...');
      const discounts = await executeQuery('SELECT package_id, discount_rate FROM package_discounts');
      
      const redisClient = await getClient();
      if (!redisClient || !redisClient.isOpen) {
        this.logger.warn('Redis client not available, skipping discount loading');
        return;
      }

      const pipeline = redisClient.multi();
      for (const discount of discounts) {
        const key = `${REDIS_KEY_PREFIX}${discount.package_id}`;
        pipeline.set(key, String(discount.discount_rate));
      }
      
      await pipeline.exec();
      
      this.logger.info(`Loaded ${discounts.length} package discounts to Redis`);
      return discounts.length;
    } catch (error) {
      this.logger.error('Failed to load package discounts to Redis:', error);
      throw error;
    }
  }

  async getDiscountRate(packageId) {
    try {
      const redisClient = await getClient();
      if (!redisClient || !redisClient.isOpen) {
        this.logger.warn('Redis client not available, returning null for discount');
        return null;
      }

      const key = `${REDIS_KEY_PREFIX}${packageId}`;
      const discountRate = await redisClient.get(key);
      return discountRate !== null ? parseFloat(discountRate) : null;
    } catch (error) {
      this.logger.error(`Failed to get discount rate for package ${packageId}:`, error);
      return null;
    }
  }

  async calculateDiscount(packageId, price, netPrice) {
    try {
      const rawDiscountRate = await this.getDiscountRate(packageId);
      
      if (rawDiscountRate === null) {
        const priceNum = parseFloat(price) || 0;
        return { discountRate: 0, discountedPrice: priceNum };
      }

      const priceNum = parseFloat(price) || 0;
      const netPriceNum = parseFloat(netPrice) || 0;
      const discountAmount = (1 - rawDiscountRate) * priceNum;

      let discountRate = 0;
      if (discountAmount > netPriceNum) {
        discountRate = rawDiscountRate;
      }

      const discountedPrice = Math.round(((1 - discountRate) * priceNum) * 100) / 100;

      return { discountRate, discountedPrice };
    } catch (error) {
      this.logger.error(`Failed to calculate discount for package ${packageId}:`, error);
      const priceNum = parseFloat(price) || 0;
      return { discountRate: 0, discountedPrice: priceNum };
    }
  }
}

module.exports = DiscountService;

