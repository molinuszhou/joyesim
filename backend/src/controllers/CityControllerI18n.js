const Joi = require('joi');
const CityServiceImpl = require('../servicesimpl/CityServiceImpl');
const { getLogger } = require('../config/logger');

/**
 * 城市控制器（国际化版本）
 * 处理城市相关的HTTP请求，支持多语言
 */
class CityControllerI18n {
  constructor() {
    this.logger = getLogger('city-controller');
    this.cityService = new CityServiceImpl();
  }

  /**
   * 根据类型获取城市信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getCitiesByType(req, res, next) {
    try {
      const { type } = req.params;
      const language = req.language;

      // 数据验证
      const typeSchema = Joi.object({
        type: Joi.string().valid('popular', 'all', 'region', 'global').required(),
      });

      const { error } = typeSchema.validate({ type });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取城市信息
      const result = await this.cityService.getCitiesByType(type, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取城市信息失败:', error);
      res.i18nError('cities_get_failed', 500);
    }
  }

  /**
   * 获取所有城市信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getAllCities(req, res, next) {
    try {
      // 调用服务层获取所有城市信息
      const language = req.language;
      const result = await this.cityService.getAllCities(language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取所有城市信息失败:', error);
      res.i18nError('cities_get_failed', 500);
    }
  }

  /**
   * 根据城市ID获取城市信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getCityById(req, res, next) {
    try {
      const { cityId } = req.params;
      const language = req.language;

      // 数据验证
      const cityIdSchema = Joi.object({
        cityId: Joi.number().integer().positive().required(),
      });

      const { error } = cityIdSchema.validate({ cityId: parseInt(cityId) });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取城市信息
      const result = await this.cityService.getCityById(parseInt(cityId), language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取城市信息失败:', error);
      res.i18nError('city_get_failed', 500);
    }
  }

  /**
   * 根据城市slug获取城市信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getCityBySlug(req, res, next) {
    try {
      const { slug } = req.params;
      const language = req.language;
      // 数据验证
      const slugSchema = Joi.object({
        slug: Joi.string().required(),
      });

      const { error } = slugSchema.validate({ slug });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层获取城市信息
      const result = await this.cityService.getCityBySlug(slug, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取城市信息失败:', error);
      res.i18nError('city_get_failed', 500);
    }
  }

  /**
   * 搜索城市和区域
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async searchCities(req, res, next) {
    try {
      const { keyword } = req.query;
      const language = req.language;
      // 数据验证
      const searchSchema = Joi.object({
        keyword: Joi.string().min(1).max(100).required(),
      });

      const { error } = searchSchema.validate({ keyword });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层搜索城市
      const result = await this.cityService.searchCities(keyword, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('搜索城市失败:', error);
      res.i18nError('search_failed', 500);
    }
  }
}

module.exports = CityControllerI18n; 