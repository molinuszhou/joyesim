/**
 * 全局折扣路由类
 * 定义全局折扣相关的API路由
 */

const express = require('express');
const GlobalDiscountController = require('../controllers/GlobalDiscountController');
const { cacheMiddleware } = require('../redis/RedisCache');

class GlobalDiscountRoutes {
  constructor() {
    this.router = express.Router();
    this.globalDiscountController = new GlobalDiscountController();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    this.router.get(
      '/',
      cacheMiddleware({ keyPrefix: 'global-discount', ttl: 60 }),
      (req, res) => this.globalDiscountController.getGlobalDiscount(req, res)
    );
  }

  /**
   * 获取路由实例
   * @returns {Object} Express路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = GlobalDiscountRoutes;

