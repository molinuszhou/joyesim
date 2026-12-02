const Joi = require('joi');
const OperatorServiceImpl = require('../servicesimpl/OperatorServiceImpl');
const { getLogger } = require('../config/logger');

/**
 * 运营商控制器（国际化版本）
 * 处理运营商相关的HTTP请求，支持多语言
 */
class OperatorControllerI18n {
  constructor() {
    this.logger = getLogger('operator-controller');
    this.operatorService = new OperatorServiceImpl();
  }

  /**
   * 根据查询关键字获取运营商列表
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getOperatorsByQuery(req, res, next) {
    try {
      const { query } = req.params;
      const language = req.language || 'zh-CN';

      // 数据验证
      const querySchema = Joi.object({
        query: Joi.string().min(1).max(100).required()
      });

      const { error } = querySchema.validate({ query });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取运营商数据
      const result = await this.operatorService.getOperatorsByQuery(query, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取运营商列表失败:', error);
      res.i18nError('operators_query_failed', 500);
    }
  }

  /**
   * 根据套餐ID获取套餐详情
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getPackageById(req, res, next) {
    try {
      const { packageId } = req.params;
      const language = req.language || 'zh-CN';

      // 数据验证
      const packageSchema = Joi.object({
        packageId: Joi.string().min(1).max(100).required()
      });

      const { error } = packageSchema.validate({ packageId });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取套餐详情
      const result = await this.operatorService.getPackageById(packageId, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取套餐详情失败:', error);
      res.i18nError('package_detail_failed', 500);
    }
  }

  /**
   * 根据运营商ID和套餐类型获取套餐列表
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getPackagesByOperatorAndType(req, res, next) {
    try {
      const { operatorId, packageType } = req.params;
      const language = req.language || 'zh-CN';

      // 数据验证
      const packageSchema = Joi.object({
        operatorId: Joi.number().integer().positive().required(),
        packageType: Joi.string().min(1).max(50).required()
      });

      const { error } = packageSchema.validate({ 
        operatorId: parseInt(operatorId), 
        packageType
      });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取套餐列表
      const result = await this.operatorService.getPackagesByOperatorAndType(
        parseInt(operatorId), 
        packageType, 
        language
      );
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取套餐列表失败:', error);
      res.i18nError('packages_query_failed', 500);
    }
  }

  /**
   * 根据套餐ID获取运营商信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getOperatorById(req, res, next) {
    try {
      const { packageId } = req.params;
      const language = req.language || 'zh-CN';

      // 数据验证
      const operatorSchema = Joi.object({
        packageId: Joi.string().min(1).max(100).required()
      });

      const { error } = operatorSchema.validate({ packageId });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取运营商信息
      const result = await this.operatorService.getOperatorById(packageId, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取运营商信息失败:', error);
      res.i18nError('operator_query_failed', 500);
    }
  }
}

module.exports = OperatorControllerI18n; 