/**
 * 全局折扣控制器类
 * 处理全局折扣相关的HTTP请求
 */

const GlobalDiscountService = require('../services/GlobalDiscountService');
const { getLogger } = require('../config/logger');

class GlobalDiscountController {
  constructor() {
    this.logger = getLogger('global-discount-controller');
    this.globalDiscountService = new GlobalDiscountService();
  }

  /**
   * 获取全局折扣
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getGlobalDiscount(req, res) {
    try {
      const result = await this.globalDiscountService.getGlobalDiscount();

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 500);
      }
    } catch (error) {
      this.logger.error('获取全局折扣控制器错误:', error);
      res.i18nError('internal_server_error', 500);
    }
  }
}

module.exports = GlobalDiscountController;

