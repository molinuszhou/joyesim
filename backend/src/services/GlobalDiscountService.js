/**
 * 全局折扣服务类
 * 处理全局折扣相关的业务逻辑
 */

const { executeQuery } = require('../config/database');
const { getLogger } = require('../config/logger');

class GlobalDiscountService {
  constructor() {
    this.logger = getLogger('global-discount-service');
  }

  /**
   * 获取全局折扣
   * @returns {Object} 操作结果
   */
  async getGlobalDiscount() {
    try {
      const result = await executeQuery(
        'SELECT discount FROM global_discount ORDER BY id DESC LIMIT 1'
      );

      if (result && result.length > 0) {
        return {
          success: true,
          message: 'global_discount_fetched',
          data: {
            discount: parseFloat(result[0].discount) || 0
          }
        };
      } else {
        // 如果没有记录，返回默认值0
        return {
          success: true,
          message: 'global_discount_fetched',
          data: {
            discount: 0
          }
        };
      }
    } catch (error) {
      this.logger.error('获取全局折扣失败:', error);
      return {
        success: false,
        message: 'global_discount_fetch_failed',
        error: error.message
      };
    }
  }
}

module.exports = GlobalDiscountService;

