/**
 * 支付路由类
 * 定义银行卡管理和支付相关的API路由
 */

const express = require('express');
const PaymentController = require('../controllers/PaymentController');
const AuthMiddleware = require('../middleware/AuthMiddleware');
const { cacheMiddleware, invalidateCache } = require('../redis/RedisCache');

class PaymentRoutes {
  constructor() {
    this.router = express.Router();
    this.paymentController = new PaymentController();
    this.authMiddleware = new AuthMiddleware();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    // 银行卡管理路由（需要认证）
    this.router.use('/bank-cards', this.authMiddleware.authenticateToken.bind(this.authMiddleware));
    
    // 添加银行卡
    this.router.post(
      '/bank-cards',
      invalidateCache(['payment:bank-cards:*']),
      this.paymentController.addBankCard.bind(this.paymentController)
    );
    
    this.router.get(
      '/bank-cards',
      cacheMiddleware({ keyPrefix: 'payment:bank-cards', ttl: 20, varyByUser: true }),
      this.paymentController.getBankCards.bind(this.paymentController)
    );
    
    this.router.get(
      '/bank-cards/:cardId',
      cacheMiddleware({ keyPrefix: 'payment:bank-card-detail', ttl: 20, varyByUser: true }),
      this.paymentController.getBankCard.bind(this.paymentController)
    );
    
    // 设置默认银行卡
    this.router.put(
      '/bank-cards/:cardId/default',
      invalidateCache(['payment:bank-cards:*']),
      this.paymentController.setDefaultBankCard.bind(this.paymentController)
    );
    
    // 删除银行卡
    this.router.delete(
      '/bank-cards/:userId/:cardId',
      invalidateCache(['payment:bank-cards:*']),
      this.paymentController.deleteBankCard.bind(this.paymentController)
    );

    // 支付相关路由（需要认证）
    this.router.use('/payments', this.authMiddleware.authenticateToken.bind(this.authMiddleware));
    
    // 创建支付订单（临时支付方式，不保存银行卡）
    this.router.post(
      '/payments',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.createPayment.bind(this.paymentController)
    );
    
    // 使用已保存的银行卡创建支付订单（不需要前端输入卡号）
    this.router.post(
      '/payments/saved-card',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.createPaymentWithSavedCard.bind(this.paymentController)
    );
    
    // 验证支付状态
    this.router.post(
      '/payments/verify-status',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.verifyPaymentStatus.bind(this.paymentController)
    );
    
    this.router.get(
      '/payments',
      cacheMiddleware({ keyPrefix: 'payment:orders', ttl: 20, varyByUser: true, includeQuery: true }),
      this.paymentController.getPaymentOrders.bind(this.paymentController)
    );
    
    this.router.get(
      '/payments/:orderId',
      cacheMiddleware({ keyPrefix: 'payment:order-detail', ttl: 20, varyByUser: true }),
      this.paymentController.getPaymentOrder.bind(this.paymentController)
    );
    
    this.router.get(
      '/payments/:orderId/status',
      cacheMiddleware({ keyPrefix: 'payment:status', ttl: 10, varyByUser: true }),
      this.paymentController.getPaymentStatus.bind(this.paymentController)
    );

    // 验证Stripe支付并履约（类似苹果支付的verifyOrder）
    this.router.post(
      '/payments/verify',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.verifyStripePayment.bind(this.paymentController)
    );

    // 合并验证Stripe支付并履约（支持普通订单和充值套餐，与苹果支付验证接口返回数据格式保持一致）
    this.router.post(
      '/payments/verify-merged',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.verifyStripePaymentMerged.bind(this.paymentController)
    );

    // 使用已保存银行卡完成支付并履约（方式二：前端只需传入用户ID、银行卡ID、订单ID、订单类型）
    this.router.post(
      '/payments/pay-with-saved-card',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.payAndFulfillWithSavedCard.bind(this.paymentController)
    );

    // Stripe Webhook路由（不需要认证，但需要签名验证）
    this.router.post(
      '/webhook/stripe',
      invalidateCache(['payment:orders:*', 'payment:status:*']),
      this.paymentController.handleWebhook.bind(this.paymentController)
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

module.exports = PaymentRoutes;
