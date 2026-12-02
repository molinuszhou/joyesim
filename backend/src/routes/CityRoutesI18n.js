const express = require('express');
const CityControllerI18n = require('../controllers/CityControllerI18n');
const { cacheMiddleware } = require('../redis/RedisCache');

/**
 * 城市路由（国际化版本）
 * 处理城市相关的路由，支持多语言
 */
class CityRoutesI18n {
  constructor() {
    this.router = express.Router();
    this.cityController = new CityControllerI18n();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    this.router.get('/type/:type', cacheMiddleware({ keyPrefix: 'cities:type', ttl: 45 }), (req, res, next) => this.cityController.getCitiesByType(req, res, next));
    
    this.router.get('/all', cacheMiddleware({ keyPrefix: 'cities:all', ttl: 45 }), (req, res, next) => this.cityController.getAllCities(req, res, next));
    
    this.router.get('/id/:cityId', cacheMiddleware({ keyPrefix: 'cities:id', ttl: 45 }), (req, res, next) => this.cityController.getCityById(req, res, next));
    
    this.router.get('/slug/:slug', cacheMiddleware({ keyPrefix: 'cities:slug', ttl: 45 }), (req, res, next) => this.cityController.getCityBySlug(req, res, next));
    
    this.router.get('/search', cacheMiddleware({ keyPrefix: 'cities:search', ttl: 30, includeQuery: true }), (req, res, next) => this.cityController.searchCities(req, res, next));
  }

  /**
   * 获取路由实例
   * @returns {Object} Express路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = CityRoutesI18n; 