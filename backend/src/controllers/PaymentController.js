/**
 * 支付控制器类
 * 处理银行卡管理和支付相关的HTTP请求
 */

const PaymentService = require('../services/PaymentService');
const AuthMiddleware = require('../middleware/AuthMiddleware');
const { getLogger } = require('../config/logger');
const { STRIPE_WEBHOOK_SECRET , stripe} = require('../config/stripe');

class PaymentController {
  constructor() {
    this.logger = getLogger('payment-controller');
    this.paymentService = new PaymentService();
    this.authMiddleware = new AuthMiddleware();
  }

  /**
   * 添加银行卡
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async addBankCard(req, res) {
    try {
      const cardData = req.body;
      const userId = cardData.userId;
      delete cardData.userId;

      // 验证必需字段
      const requiredFields = ['card_name', 'card_number', 'cardholder_name', 'expiry_month', 'expiry_year', 'cvv'];
      const missingFields = requiredFields.filter(field => !cardData[field]);

      if (missingFields.length > 0) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.paymentService.addBankCard(userId, cardData);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        if (result.errors && result.errors.length > 0) {
          // 返回第一个验证错误
          res.i18nError(result.errors[0], 400);
        } else {
          res.i18nError(result.message, 400);
        }
      }
    } catch (error) {
      this.logger.error('添加银行卡控制器错误:', error);
      res.i18nError('bank_card_add_failed', 500);
    }
  }

  /**
   * 获取用户银行卡列表
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getBankCards(req, res) {
    try {
      const userId = req.user.id;
      const result = await this.paymentService.getBankCards(userId);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取银行卡列表控制器错误:', error);
      res.i18nError('bank_card_list_failed', 500);
    }
  }

  /**
   * 获取银行卡详情
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getBankCard(req, res) {
    try {
      const userId = req.params.userId;
      const cardId = parseInt(req.params.cardId);

      if (isNaN(cardId)) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.paymentService.getBankCard(userId, cardId);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取银行卡详情控制器错误:', error);
      res.i18nError('bank_card_get_failed', 500);
    }
  }

  /**
   * 设置默认银行卡
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async setDefaultBankCard(req, res) {
    try {
      const userId = req.params.userId;
      const cardId = parseInt(req.params.cardId);

      if (isNaN(cardId)) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.paymentService.setDefaultBankCard(userId, cardId);

      if (result.success) {
        res.i18nSuccess(result.message);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('设置默认银行卡控制器错误:', error);
      res.i18nError('bank_card_set_default_failed', 500);
    }
  }

  /**
   * 删除银行卡
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async deleteBankCard(req, res) {
    try {
      const userId = req.params.userId;
      const cardId = parseInt(req.params.cardId);

      if (isNaN(cardId)) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.paymentService.deleteBankCard(userId, cardId);

      if (result.success) {
        res.i18nSuccess(result.message);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('删除银行卡控制器错误:', error);
      res.i18nError('bank_card_delete_failed', 500);
    }
  }

  /**
   * 创建支付订单
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async createPayment(req, res) {
    try {
    //   const userId = req.user.id;
      const paymentData = req.body;

      // 验证必需字段
      const requiredFields = ['amount', 'currency'];
      const missingFields = requiredFields.filter(field => !paymentData[field]);

      if (missingFields.length > 0) {
        return res.i18nError('validation_error', 400);
      }

      // 验证金额
      if (isNaN(paymentData.amount) || paymentData.amount <= 0) {
        return res.i18nError('payment_amount_invalid', 400);
      }

      const result = await this.paymentService.createPaymentIntent(paymentData);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('创建支付订单控制器错误:', error);
      res.i18nError('payment_create_failed', 500);
    }
  }

  /**
   * 验证支付状态
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async verifyPaymentStatus(req, res) {
    try {
      const { payment_intent_id } = req.body;

      if (!payment_intent_id) {
        return res.i18nError('payment_intent_required', 400);
      }

      const result = await this.paymentService.verifyPaymentStatus(payment_intent_id);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('验证支付状态控制器错误:', error);
      res.i18nError('payment_verify_failed', 500);
    }
  }

  /**
   * 获取支付订单详情
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getPaymentOrder(req, res) {
    try {
      const userId = req.user.id;
      const orderId = parseInt(req.params.orderId);

      if (isNaN(orderId)) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.paymentService.getPaymentOrder(userId, orderId);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取支付订单详情控制器错误:', error);
      res.i18nError('payment_get_failed', 500);
    }
  }

  /**
   * 获取用户支付订单列表
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getPaymentOrders(req, res) {
    try {
      const userId = req.user.id;
      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status
      };

      const result = await this.paymentService.getPaymentOrders(userId, options);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('获取支付订单列表控制器错误:', error);
      res.i18nError('payment_list_failed', 500);
    }
  }

  /**
   * 处理Stripe Webhook
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async handleWebhook(req, res) {
    try {
      // req.body 现在应该是 Buffer（来自 express.raw()）
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
      
      this.logger.info('Stripe webhook request payload', {
        headers: req.headers,
        bodyLength: rawBody.length,
        bodyPreview: rawBody.toString('utf8').substring(0, 200)
      });

      const sig = req.headers['stripe-signature'];
      this.logger.info("sig: ===================", sig)
      const endpointSecret = STRIPE_WEBHOOK_SECRET;
      if (!endpointSecret) {
        this.logger.error('STRIPE_WEBHOOK_SECRET is not set');
        return res.status(400).json({ error: 'Webhook secret not configured' });
      }

      let event;

      try {
        // 使用原始 Buffer 进行签名验证
        event = stripe.webhooks.constructEvent(rawBody, sig, endpointSecret);
      } catch (err) {
        this.logger.error('Webhook签名验证失败:', err.message);
        return res.status(400).json({ error: 'Webhook signature verification failed' });
      }

      const result = await this.paymentService.handleStripeWebhook(event);

      if (result.success) {
        res.i18nSuccess(result.message);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('处理Stripe Webhook控制器错误:', error);
      res.i18nError('stripe_webhook_failed', 500);
    }
  }

  /**
   * 获取支付状态
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getPaymentStatus(req, res) {
    try {
      const userId = req.user.id;
      const orderId = parseInt(req.params.orderId);

      if (isNaN(orderId)) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.paymentService.getPaymentOrder(userId, orderId);

      if (result.success) {
        res.i18nSuccess(result.message, {
          status: result.data.status,
          amount: result.data.amount,
          currency: result.data.currency,
          order_number: result.data.order_number
        });
      } else {
        res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取支付状态控制器错误:', error);
      res.i18nError('payment_get_failed', 500);
    }
  }

  /**
   * 使用已保存的银行卡创建支付意图
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async createPaymentWithSavedCard(req, res) {
    try {
      const paymentData = req.body;
      const userId = req.user.id;

      // 验证必需字段
      const requiredFields = ['bankCardId', 'amount', 'currency'];
      const missingFields = requiredFields.filter(field => !paymentData[field]);

      if (missingFields.length > 0) {
        return res.i18nError('validation_error', 400);
      }

      // 验证金额
      if (isNaN(paymentData.amount) || paymentData.amount <= 0) {
        return res.i18nError('payment_amount_invalid', 400);
      }

      const result = await this.paymentService.createPaymentIntentWithSavedCard({
        ...paymentData,
        userId: userId
      });

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('使用已保存银行卡创建支付控制器错误:', error);
      res.i18nError('payment_create_failed', 500);
    }
  }

  /**
   * 验证Stripe支付并履约（类似苹果支付的verifyOrder）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async verifyStripePayment(req, res) {
    try {
      const { payment_intent_id, orderId } = req.body;

      if (!payment_intent_id) {
        return res.i18nError('payment_intent_required', 400);
      }

      if (!orderId) {
        return res.i18nError('order_id_required', 400);
      }

      const result = await this.paymentService.verifyAndFulfillStripePayment(payment_intent_id, parseInt(orderId));

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('验证Stripe支付控制器错误:', error);
      res.i18nError('verify_stripe_payment_failed', 500);
    }
  }

  /**
   * 合并验证Stripe支付并履约（支持普通订单和充值套餐）
   * 根据订单类型参数调用相应的履约逻辑，与苹果支付验证接口返回数据格式保持一致
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async verifyStripePaymentMerged(req, res) {
    try {
      const { payment_intent_id, orderId, orderType } = req.body;

      if (!payment_intent_id) {
        return res.i18nError('payment_intent_required', 400);
      }

      if (!orderId) {
        return res.i18nError('order_id_required', 400);
      }

      if (!orderType) {
        return res.i18nError('order_type_required', 400);
      }

      // 验证订单类型
      if (!['sim', 'topup'].includes(orderType)) {
        return res.i18nError('invalid_order_type', 400);
      }

      const result = await this.paymentService.verifyAndFulfillStripePaymentMerged(payment_intent_id, parseInt(orderId), orderType);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('合并验证Stripe支付控制器错误:', error);
      res.i18nError('verify_stripe_payment_failed', 500);
    }
  }

  /**
   * 使用已保存银行卡完成支付并履约（方式二：前端只需传入用户ID、银行卡ID、订单ID、订单类型）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async payAndFulfillWithSavedCard(req, res) {
    try {
      const { bankCardId, orderId, orderType } = req.body;
      const userId = req.user.id;

      // 验证必需字段
      if (!bankCardId) {
        return res.i18nError('bank_card_id_required', 400);
      }
      if (!orderId) {
        return res.i18nError('order_id_required', 400);
      }
      if (!orderType) {
        return res.i18nError('order_type_required', 400);
      }
      if (!['sim', 'topup'].includes(orderType)) {
        return res.i18nError('invalid_order_type', 400);
      }

      const result = await this.paymentService.payAndFulfillWithSavedCard(userId, bankCardId, orderId, orderType);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('已保存银行卡支付并履约控制器错误:', error);
      res.i18nError('saved_card_payment_failed', 500);
    }
  }
}

module.exports = PaymentController;
