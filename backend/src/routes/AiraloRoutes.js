const express = require('express');
const router = express.Router();
const airaloController = require('../controllers/airalocontroller');
const { cacheMiddleware, invalidateCache } = require('../redis/RedisCache');

router.get('/packages', cacheMiddleware({ keyPrefix: 'airalo:packages', ttl: 45, includeQuery: true }), airaloController.getAllPackages);
router.get('/packages/local', cacheMiddleware({ keyPrefix: 'airalo:packages:local', ttl: 45, includeQuery: true }), airaloController.getLocalPackages);
router.get('/packages/global', cacheMiddleware({ keyPrefix: 'airalo:packages:global', ttl: 45, includeQuery: true }), airaloController.getGlobalPackages);
router.get('/packages/country/:country_code', cacheMiddleware({ keyPrefix: 'airalo:packages:country', ttl: 45 }), airaloController.getCountryPackages);
router.get('/packages/sim', cacheMiddleware({ keyPrefix: 'airalo:packages:sim', ttl: 45, includeQuery: true }), airaloController.getSimPackages);

// 订单相关路由
router.post('/orders/single', invalidateCache(['airalo:orders:*']), airaloController.createSingleOrder);
router.post('/orders/async', invalidateCache(['airalo:orders:*']), airaloController.createAsyncOrder);
router.post('/orders/email-share', invalidateCache(['airalo:orders:*']), airaloController.orderWithEmailSimShare);
router.post('/orders/bulk', invalidateCache(['airalo:orders:*']), airaloController.orderBulk);
router.post('/orders/bulk-async', invalidateCache(['airalo:orders:*']), airaloController.orderAsyncBulk);

router.get('/sim/:iccid/usage', cacheMiddleware({ keyPrefix: 'airalo:sim:usage', ttl: 15 }), airaloController.simUsage);
router.get('/sim/bulk-usage/:iccids', cacheMiddleware({ keyPrefix: 'airalo:sim:bulk-usage', ttl: 15 }), airaloController.simUsageBulk);
router.get('/sim/:iccid/topups', cacheMiddleware({ keyPrefix: 'airalo:sim:topups', ttl: 45 }), airaloController.getSimTopups);
router.get('/sim/:iccid/package-history', cacheMiddleware({ keyPrefix: 'airalo:sim:history', ttl: 20 }), airaloController.getSimPackageHistory);
router.post('/sim/topup', invalidateCache(['airalo:sims:*', 'airalo:sim:*', 'airalo:topups:*']), airaloController.simTopup);

// 优惠券相关路由
router.post('/vouchers', invalidateCache(['airalo:vouchers:*']), airaloController.voucher);
router.post('/esim-vouchers', invalidateCache(['airalo:vouchers:*']), airaloController.esimVouchers);

router.get('/exchange-rates/:to', cacheMiddleware({ keyPrefix: 'airalo:exchange-rates', ttl: 25 }), airaloController.getExchangeRates);
router.get('/exchange-rates/:date/:to', cacheMiddleware({ keyPrefix: 'airalo:exchange-rates:history', ttl: 25 }), airaloController.getExchangeRates);

router.get('/sim/simInstructions/:iccid/:language', cacheMiddleware({ keyPrefix: 'airalo:sim:instructions', ttl: 50 }), airaloController.getSimInstructions);

// 未来订单相关路由
router.post('/future-orders', invalidateCache(['airalo:orders:*']), airaloController.createFutureOrder);
router.post('/future-orders/cancel', invalidateCache(['airalo:orders:*']), airaloController.cancelFutureOrder);

module.exports = router; 