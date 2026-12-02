const express = require('express');
const AiraloControllerI18n = require('../controllers/AiraloControllerI18n');
const { cacheMiddleware, invalidateCache } = require('../redis/RedisCache');

const ORDER_CACHE_PATTERNS = [
  'airalo:orders:*',
  'airalo:user-orders:*',
  'airalo:user-orders-detail:*'
];
const SIM_CACHE_PATTERNS = [
  'airalo:sims:*',
  'airalo:sim:*',
  'airalo:topups:*'
];

/**
 * Airalo路由（国际化版本）
 * 处理Airalo相关的路由，支持多语言
 */
class AiraloRoutesI18n {
  constructor() {
    this.router = express.Router();
    this.airaloController = new AiraloControllerI18n();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    this.router.get(
      '/packages',
      cacheMiddleware({ keyPrefix: 'airalo:packages', ttl: 45, includeQuery: true }),
      (req, res) => this.airaloController.getAllPackages(req, res)
    );
    this.router.get(
      '/packages/local',
      cacheMiddleware({ keyPrefix: 'airalo:packages:local', ttl: 45, includeQuery: true }),
      (req, res) => this.airaloController.getLocalPackages(req, res)
    );
    this.router.get(
      '/packages/global',
      cacheMiddleware({ keyPrefix: 'airalo:packages:global', ttl: 45, includeQuery: true }),
      (req, res) => this.airaloController.getGlobalPackages(req, res)
    );
    this.router.get(
      '/packages/country',
      cacheMiddleware({ keyPrefix: 'airalo:packages:country', ttl: 45, includeQuery: true }),
      (req, res) => this.airaloController.getCountryPackages(req, res)
    );
    this.router.get(
      '/packages/region',
      cacheMiddleware({ keyPrefix: 'airalo:packages:region', ttl: 45, includeQuery: true }),
      (req, res) => this.airaloController.getRegionPackages(req, res)
    );

    this.router.post(
      '/orders',
      invalidateCache(ORDER_CACHE_PATTERNS),
      (req, res) => this.airaloController.createOrder(req, res)
    );
    this.router.get(
      '/orders',
      cacheMiddleware({ keyPrefix: 'airalo:orders', ttl: 20, includeQuery: true }),
      (req, res) => this.airaloController.getOrders(req, res)
    );
    this.router.get(
      '/orders/:orderId',
      cacheMiddleware({ keyPrefix: 'airalo:orders:detail', ttl: 20 }),
      (req, res) => this.airaloController.getOrder(req, res)
    );
    this.router.get(
      '/orders/code/:orderCode',
      cacheMiddleware({ keyPrefix: 'airalo:orders:code', ttl: 20 }),
      (req, res) => this.airaloController.getOrderByCode(req, res)
    );
    this.router.get(
      '/users/:userId/orders',
      cacheMiddleware({ keyPrefix: 'airalo:user-orders', ttl: 20 }),
      (req, res) => this.airaloController.getUserOrders(req, res)
    );

    this.router.get(
      '/users/:userId/orders-with-detail',
      cacheMiddleware({ keyPrefix: 'airalo:user-orders-detail', ttl: 20 }),
      (req, res) => this.airaloController.getOrdersByUserId(req, res)
    );
    this.router.get(
      '/users/:userId/orders/exists',
      cacheMiddleware({ keyPrefix: 'airalo:user-orders-exists', ttl: 30 }),
      (req, res) => this.airaloController.hasOrdersByUserId(req, res)
    );
    // 更新订单状态
    this.router.put(
      '/orders/:orderId/status',
      invalidateCache(ORDER_CACHE_PATTERNS),
      (req, res) => this.airaloController.updateOrderStatus(req, res)
    );
    
    this.router.post(
      '/orders/verify',
      invalidateCache(ORDER_CACHE_PATTERNS),
      (req, res) => this.airaloController.verifyOrder(req, res)
    );
    this.router.put(
      '/orders/:orderId/archive',
      invalidateCache(ORDER_CACHE_PATTERNS),
      (req, res) => this.airaloController.archiveOrder(req, res)
    );
    this.router.put(
      '/orders/:orderId/unarchive',
      invalidateCache(ORDER_CACHE_PATTERNS),
      (req, res) => this.airaloController.unarchiveOrder(req, res)
    );
    
    this.router.delete(
      '/orders/:orderId',
      invalidateCache(ORDER_CACHE_PATTERNS),
      (req, res) => this.airaloController.deleteOrder(req, res)
    );

    // 充值订单相关路由
    this.router.post(
      '/topups',
      invalidateCache(SIM_CACHE_PATTERNS),
      (req, res) => this.airaloController.createTopupOrder(req, res)
    );
    this.router.post(
      '/topups/verify',
      invalidateCache(SIM_CACHE_PATTERNS),
      (req, res) => this.airaloController.verifyTopupOrder(req, res)
    );

    this.router.get(
      '/sims/:simId/packages',
      cacheMiddleware({ keyPrefix: 'airalo:sims:packages', ttl: 45 }),
      (req, res) => this.airaloController.getSimPackages(req, res)
    );
    this.router.get(
      '/sims/:simId/topups',
      cacheMiddleware({ keyPrefix: 'airalo:sims:topups', ttl: 45 }),
      (req, res) => this.airaloController.getSimTopups(req, res)
    );
    this.router.get(
      '/sims/:simId/usage',
      cacheMiddleware({ keyPrefix: 'airalo:sims:usage', ttl: 15 }),
      (req, res) => this.airaloController.getSimUsage(req, res)
    );
    this.router.get(
      '/sims/:simId/instructions',
      cacheMiddleware({ keyPrefix: 'airalo:sims:instructions', ttl: 50 }),
      (req, res) => this.airaloController.getSimInstructions(req, res)
    );
    this.router.get(
      '/sim/:iccid/usage',
      cacheMiddleware({ keyPrefix: 'airalo:sim:usage', ttl: 15 }),
      (req, res) => this.airaloController.getSimUsageByIccid(req, res)
    );
    this.router.get(
      '/sim/:iccid/instructions',
      cacheMiddleware({ keyPrefix: 'airalo:sim:instructions', ttl: 50 }),
      (req, res) => this.airaloController.getSimInstructionsByIccid(req, res)
    );
    this.router.post(
      '/sim/topup',
      invalidateCache(SIM_CACHE_PATTERNS),
      (req, res) => this.airaloController.simTopup(req, res)
    );

    this.router.get(
      '/exchange-rates',
      cacheMiddleware({ keyPrefix: 'airalo:exchange-rates', ttl: 25 }),
      (req, res) => this.airaloController.getExchangeRates(req, res)
    );

    this.router.get(
      '/compatible-devices-lite/fetch',
      cacheMiddleware({ keyPrefix: 'airalo:devices:fetch-lite', ttl: 50 }),
      (req, res) => this.airaloController.fetchCompatibleDevicesLite(req, res)
    );
    this.router.get(
      '/compatible-devices-lite',
      cacheMiddleware({ keyPrefix: 'airalo:devices:lite', ttl: 50 }),
      (req, res) => this.airaloController.getCompatibleDevices(req, res)
    );

    // 套餐历史记录相关路由
    this.router.post(
      '/package-history/sync',
      invalidateCache(['airalo:packages:*', 'airalo:sims:*', 'airalo:sim:*', 'airalo:sim:history:*']),
      (req, res) => this.airaloController.manualSyncPackageHistory(req, res)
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

module.exports = AiraloRoutesI18n; 