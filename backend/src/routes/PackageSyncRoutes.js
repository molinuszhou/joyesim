const express = require('express');
const PackageSyncController = require('../controllers/PackageSyncController');
const { cacheMiddleware, invalidateCache } = require('../redis/RedisCache');

const PACKAGE_CACHE_PATTERNS = [
  'package-sync:status:*',
  'airalo:packages:*',
  'airalo:sims:*',
  'airalo:sim:*',
  'airalo:sim:history:*',
  'airalo:package-history:*',
  'airalo:operators:*'
];

/**
 * 套餐同步路由
 * 提供套餐同步相关的API接口
 */
class PackageSyncRoutes {
  constructor() {
    this.router = express.Router();
    this.controller = new PackageSyncController();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    // 手动触发同步
    this.router.post(
      '/manual-sync',
      invalidateCache(PACKAGE_CACHE_PATTERNS),
      (req, res) => {
        this.controller.manualSync(req, res);
      }
    );

    this.router.get(
      '/status',
      cacheMiddleware({ keyPrefix: 'package-sync:status', ttl: 15 }),
      (req, res) => {
        this.controller.getSyncStatus(req, res);
      }
    );

    // 启动同步服务
    this.router.post(
      '/start',
      invalidateCache(PACKAGE_CACHE_PATTERNS),
      (req, res) => {
        this.controller.startSync(req, res);
      }
    );

    // 停止同步服务
    this.router.post(
      '/stop',
      invalidateCache(PACKAGE_CACHE_PATTERNS),
      (req, res) => {
        this.controller.stopSync(req, res);
      }
    );
  }

  /**
   * 获取路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = PackageSyncRoutes; 