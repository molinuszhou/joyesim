const express = require('express');
const OperatorControllerI18n = require('../controllers/OperatorControllerI18n');
const { cacheMiddleware } = require('../redis/RedisCache');

/**
 * 运营商路由（国际化版本）
 * 处理运营商相关的路由，支持多语言
 */
class OperatorRoutesI18n {
  constructor() {
    this.router = express.Router();
    this.operatorController = new OperatorControllerI18n();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    this.router.get('/query/:query', cacheMiddleware({ keyPrefix: 'operators:query', ttl: 45 }), (req, res, next) => this.operatorController.getOperatorsByQuery(req, res, next));
    
    this.router.get('/package/:packageId', cacheMiddleware({ keyPrefix: 'operators:package', ttl: 45 }), (req, res, next) => this.operatorController.getPackageById(req, res, next));
    
    this.router.get('/operator/:operatorId/packages/:packageType', cacheMiddleware({ keyPrefix: 'operators:packages-by-type', ttl: 45 }), (req, res, next) => this.operatorController.getPackagesByOperatorAndType(req, res, next));
    
    this.router.get('/operator/:packageId', cacheMiddleware({ keyPrefix: 'operators:detail', ttl: 45 }), (req, res, next) => this.operatorController.getOperatorById(req, res, next));
  }

  /**
   * 获取路由实例
   * @returns {Object} Express路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = OperatorRoutesI18n; 