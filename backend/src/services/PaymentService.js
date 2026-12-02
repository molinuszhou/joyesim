/**
 * 支付服务类
 * 处理银行卡管理和Stripe支付相关业务逻辑
 */

const { executeQuery, executeTransaction } = require('../config/database');
const { 
  stripe, 
  STRIPE_CONFIG, 
  STRIPE_PUBLISHABLE_KEY,
  formatAmount, 
  formatAmountFromCents,
  isValidCurrency,
  getCardBrand,
  isValidCardNumber,
  isValidCVV,
  isValidExpiryDate
} = require('../config/stripe');
const OrderServiceImpl = require('../servicesimpl/OrderServiceImpl');
const { getLogger } = require('../config/logger');

class PaymentService {
  constructor() {
    this.logger = getLogger('payment');
    this.orderService = new OrderServiceImpl();
  }


  /**
   * 生成订单号
   * @returns {string} 订单号
   */
  generateOrderNumber() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `PAY_${timestamp}_${random}`.toUpperCase();
  }

  /**
   * 提取Payment Intent ID（从client_secret中提取）
   * @param {string} actualPaymentIntentIdOrSecret - 可能是完整的client_secret或只是payment_intent_id
   * @returns {string} 提取的payment_intent_id
   */
  extractPaymentIntentId(actualPaymentIntentIdOrSecret) {
    if (!actualPaymentIntentIdOrSecret) {
      return '';
    }
    
    // 如果包含_secret_，则提取前面的部分
    if (actualPaymentIntentIdOrSecret.includes('_secret_')) {
      return actualPaymentIntentIdOrSecret.split('_secret_')[0];
    }
    
    // 否则直接返回原值
    return actualPaymentIntentIdOrSecret;
  }

  /**
   * 验证银行卡信息
   * @param {Object} cardData - 银行卡数据
   * @returns {Object} 验证结果
   */
  validateCardData(cardData) {
    const errors = [];

    if (!cardData.card_number || !isValidCardNumber(cardData.card_number)) {
      errors.push('card_number_invalid');
    }

    if (!cardData.cardholder_name) {
      errors.push('cardholder_name_required');
    }

    if (!cardData.expiry_month || !cardData.expiry_year || !isValidExpiryDate(cardData.expiry_month, cardData.expiry_year)) {
      errors.push('expiry_date_invalid');
    }

    if (!cardData.cvv || !isValidCVV(cardData.cvv)) {
      errors.push('cvv_invalid');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * 添加银行卡
   * @param {number} userId - 用户ID
   * @param {Object} cardData - 银行卡数据
   * @returns {Object} 操作结果
   */
  async addBankCard(userId, cardData) {
    try {
      // 验证银行卡信息
      const validation = this.validateCardData(cardData);
      if (!validation.isValid) {
        return {
          success: false,
          message: 'validation_error',
          errors: validation.errors
        };
      }

      // 获取卡片品牌
      const cardBrand = getCardBrand(cardData.card_number);
      const lastFourDigits = cardData.card_number.slice(-4);

      // 检查是否已存在相同的银行卡
      const existingCard = await executeQuery(
        'SELECT id FROM bank_cards WHERE user_id = ? AND last_four_digits = ? AND card_brand = ?',
        [userId, lastFourDigits, cardBrand]
      );

      if (existingCard.length > 0) {
        return {
          success: false,
          message: 'bank_card_already_exists'
        };
      }

      // 如果是第一张卡，设置为默认卡
      const userCards = await executeQuery(
        'SELECT COUNT(*) as count FROM bank_cards WHERE user_id = ?',
        [userId]
      );
      const isDefault = userCards[0].count === 0;

      // 获取或创建Stripe客户
      const customerResult = await this.getOrCreateStripeCustomer(userId);
      if (!customerResult.success) {
        return customerResult;
      }

      const { customerId: stripeCustomerId } = customerResult.data;

      // 创建Stripe Payment Method
      const paymentMethodResult = await this.createPaymentMethod(cardData);
      if (!paymentMethodResult.success) {
        return paymentMethodResult;
      }

      const paymentMethodId = paymentMethodResult.data.id;

      // 将Payment Method附加到Customer
      await stripe.paymentMethods.attach(paymentMethodId, {
        customer: stripeCustomerId
      });

      // 插入银行卡信息（只保存Stripe Payment Method ID，不保存敏感信息）
      const result = await executeQuery(
        `INSERT INTO bank_cards (user_id, card_name, card_number, cardholder_name, expiry_month, expiry_year, cvv, card_brand, last_four_digits, stripe_payment_method_id, is_default) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          cardData.card_name,
          '', // 不保存完整卡号，符合PCI DSS要求
          cardData.cardholder_name,
          cardData.expiry_month,
          cardData.expiry_year,
          '', // 不保存CVV，符合PCI DSS要求
          cardBrand,
          lastFourDigits,
          paymentMethodId,
          isDefault
        ]
      );

      this.logger.info(`银行卡添加成功 - 用户ID: ${userId}, Payment Method ID: ${paymentMethodId}, 品牌: ${cardBrand}, 末4位: ${lastFourDigits}`);

      return {
        success: true,
        message: 'bank_card_add_success',
        data: {
          id: result.insertId,
          card_name: cardData.card_name,
          cardholder_name: cardData.cardholder_name,
          card_brand: cardBrand,
          last_four_digits: lastFourDigits,
          is_default: isDefault,
          stripe_payment_method_id: paymentMethodId
        }
      };
    } catch (error) {
      this.logger.error('添加银行卡失败:', error);
      return {
        success: false,
        message: 'bank_card_add_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取用户银行卡列表
   * @param {number} userId - 用户ID
   * @returns {Object} 操作结果
   */
  async getBankCards(userId) {
    try {
      // 获取或创建Stripe客户
      const customerResult = await this.getOrCreateStripeCustomer(userId);
      if (!customerResult.success) {
        return customerResult;
      }

      const { customerId: stripeCustomerId } = customerResult.data;

      // 通过Stripe API获取客户的Payment Methods（脱敏信息）
      const stripePaymentMethods = await stripe.paymentMethods.list({
        customer: stripeCustomerId,
        type: 'card'
      });

      // 获取数据库中的银行卡记录
      const dbCards = await executeQuery(
        'SELECT id, card_name, cardholder_name, expiry_month, expiry_year, card_brand, last_four_digits, stripe_payment_method_id, is_default, is_active, created_at FROM bank_cards WHERE user_id = ? AND is_active = 1 ORDER BY is_default DESC, created_at DESC',
        [userId]
      );

      // 合并Stripe脱敏信息和数据库信息
      const cards = [];
      for (const dbCard of dbCards) {
        if (dbCard.stripe_payment_method_id) {
          // 查找对应的Stripe Payment Method
          const stripeMethod = stripePaymentMethods.data.find(pm => pm.id === dbCard.stripe_payment_method_id);
          
          if (stripeMethod && stripeMethod.card) {
            // 使用Stripe提供的脱敏信息
            cards.push({
              id: dbCard.id,
              card_name: dbCard.card_name,
              cardholder_name: dbCard.cardholder_name,
              card_brand: stripeMethod.card.brand,
              last_four_digits: stripeMethod.card.last4,
              exp_month: stripeMethod.card.exp_month,
              exp_year: stripeMethod.card.exp_year,
              is_default: dbCard.is_default,
              is_active: dbCard.is_active,
              created_at: dbCard.created_at,
              stripe_payment_method_id: dbCard.stripe_payment_method_id
            });
          } else {
            // 如果Stripe中找不到对应的Payment Method，使用数据库中的信息
            cards.push({
              id: dbCard.id,
              card_name: dbCard.card_name,
              cardholder_name: dbCard.cardholder_name,
              card_brand: dbCard.card_brand,
              last_four_digits: dbCard.last_four_digits,
              exp_month: dbCard.expiry_month,
              exp_year: dbCard.expiry_year,
              is_default: dbCard.is_default,
              is_active: dbCard.is_active,
              created_at: dbCard.created_at,
              stripe_payment_method_id: dbCard.stripe_payment_method_id,
              note: 'Payment method may be outdated'
            });
          }
        } else {
          // 旧数据，没有Stripe Payment Method ID
          cards.push({
            id: dbCard.id,
            card_name: dbCard.card_name,
            cardholder_name: dbCard.cardholder_name,
            card_brand: dbCard.card_brand,
            last_four_digits: dbCard.last_four_digits,
            exp_month: dbCard.expiry_month,
            exp_year: dbCard.expiry_year,
            is_default: dbCard.is_default,
            is_active: dbCard.is_active,
            created_at: dbCard.created_at,
            stripe_payment_method_id: null,
            note: 'Please re-add this card to enable saved card payments'
          });
        }
      }

      return {
        success: true,
        message: 'bank_card_list_success',
        data: cards
      };
    } catch (error) {
      this.logger.error('获取银行卡列表失败:', error);
      return {
        success: false,
        message: 'bank_card_list_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取银行卡详情
   * @param {number} userId - 用户ID
   * @param {number} cardId - 银行卡ID
   * @returns {Object} 操作结果
   */
  async getBankCard(userId, cardId) {
    try {
      const cards = await executeQuery(
        'SELECT id, card_name, cardholder_name, expiry_month, expiry_year, card_brand, last_four_digits, is_default, is_active, created_at FROM bank_cards WHERE id = ? AND user_id = ? AND is_active = 1',
        [cardId, userId]
      );

      if (cards.length === 0) {
        return {
          success: false,
          message: 'bank_card_not_found'
        };
      }

      return {
        success: true,
        message: 'bank_card_get_success',
        data: cards[0]
      };
    } catch (error) {
      this.logger.error('获取银行卡详情失败:', error);
      return {
        success: false,
        message: 'bank_card_get_failed',
        error: error.message
      };
    }
  }

  /**
   * 设置默认银行卡
   * @param {number} userId - 用户ID
   * @param {number} cardId - 银行卡ID
   * @returns {Object} 操作结果
   */
  async setDefaultBankCard(userId, cardId) {
    try {
      // 检查银行卡是否存在且属于该用户
      const card = await executeQuery(
        'SELECT id FROM bank_cards WHERE id = ? AND user_id = ? AND is_active = 1',
        [cardId, userId]
      );

      if (card.length === 0) {
        return {
          success: false,
          message: 'bank_card_not_found'
        };
      }

      // 开始事务
      await executeTransaction([
        // 取消所有卡的默认状态
        {
          sql: 'UPDATE bank_cards SET is_default = 0 WHERE user_id = ?',
          params: [userId]
        },
        // 设置指定卡为默认
        {
          sql: 'UPDATE bank_cards SET is_default = 1 WHERE id = ? AND user_id = ?',
          params: [cardId, userId]
        }
      ]);

      return {
        success: true,
        message: 'bank_card_set_default_success'
      };
    } catch (error) {
      this.logger.error('设置默认银行卡失败:', error);
      return {
        success: false,
        message: 'bank_card_set_default_failed',
        error: error.message
      };
    }
  }

  /**
   * 删除银行卡
   * @param {number} userId - 用户ID
   * @param {number} cardId - 银行卡ID
   * @returns {Object} 操作结果
   */
  async deleteBankCard(userId, cardId) {
    try {
      // 检查银行卡是否存在且属于该用户
      const card = await executeQuery(
        'SELECT id, is_default, stripe_payment_method_id FROM bank_cards WHERE id = ? AND user_id = ? AND is_active = 1',
        [cardId, userId]
      );

      if (card.length === 0) {
        return {
          success: false,
          message: 'bank_card_not_found'
        };
      }

      const isDefault = card[0].is_default;
      const stripePaymentMethodId = card[0].stripe_payment_method_id;

      // 删除银行卡
      const queries = [
        {
          sql: 'DELETE FROM bank_cards WHERE id = ? AND user_id = ?',
          params: [cardId, userId]
        }
      ];

      // 如果是默认卡，设置另一张卡为默认
      if (isDefault) {
        queries.push({
          sql: 'UPDATE bank_cards SET is_default = 1 WHERE user_id = ? AND is_active = 1 AND id != ? ORDER BY created_at DESC LIMIT 1',
          params: [userId, cardId]
        });
      }

      await executeTransaction(queries);

      // 如果存在Stripe Payment Method ID，尝试从Stripe中删除
      if (stripePaymentMethodId) {
        try {
          await stripe.paymentMethods.detach(stripePaymentMethodId);
          this.logger.info(`已从Stripe中删除Payment Method - ID: ${stripePaymentMethodId}, 用户ID: ${userId}, 银行卡ID: ${cardId}`);
        } catch (stripeError) {
          this.logger.error('从Stripe删除Payment Method失败:', stripeError);
          // 即使Stripe删除失败，银行卡已经从数据库中删除，不影响整体流程
        }
      }

      return {
        success: true,
        message: 'bank_card_delete_success'
      };
    } catch (error) {
      this.logger.error('删除银行卡失败:', error);
      return {
        success: false,
        message: 'bank_card_delete_failed',
        error: error.message
      };
    }
  }

  /**
   * 创建Stripe客户
   * @param {Object} userData - 用户数据
   * @returns {Object} 操作结果
   */
  async createStripeCustomer(userData) {
    try {
      const customer = await stripe.customers.create({
        email: userData.email,
        name: userData.username,
        metadata: {
          user_id: userData.id.toString(),
          platform: STRIPE_CONFIG.customerMetadata.platform
        }
      });

      return {
        success: true,
        data: customer
      };
    } catch (error) {
      this.logger.error('创建Stripe客户失败:', error);
      return {
        success: false,
        message: 'stripe_customer_create_failed',
        error: error.message
      };
    }
  }

  /**
   * 创建Customer Ephemeral Key
   * @param {string} customerId - Stripe客户ID
   * @returns {Object} 操作结果
   */
  async createEphemeralKey(customerId) {
    try {
      const ephemeralKey = await stripe.ephemeralKeys.create(
        { customer: customerId },
        { apiVersion: '2023-10-16' } // 使用最新的API版本
      );

      return {
        success: true,
        data: ephemeralKey
      };
    } catch (error) {
      this.logger.error('创建Ephemeral Key失败:', error);
      return {
        success: false,
        message: 'ephemeral_key_create_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取或创建Stripe客户（公共方法）
   * @param {number} userId - 用户ID
   * @returns {Object} 操作结果
   */
  async getOrCreateStripeCustomer(userId) {
    try {
      // 获取用户信息
      const users = await executeQuery(
        'SELECT id, username, email FROM users WHERE id = ?',
        [userId]
      );

      if (users.length === 0) {
        return {
          success: false,
          message: 'user_not_found'
        };
      }

      const user = users[0];

      // 创建或获取Stripe客户
      let stripeCustomerId;
      const existingCustomers = await executeQuery(
        'SELECT stripe_customer_id FROM payment_orders WHERE user_id = ? AND stripe_customer_id IS NOT NULL LIMIT 1',
        [userId]
      );

      if (existingCustomers.length > 0) {
        stripeCustomerId = existingCustomers[0].stripe_customer_id;
      } else {
        const customerResult = await this.createStripeCustomer(user);
        if (!customerResult.success) {
          return customerResult;
        }
        stripeCustomerId = customerResult.data.id;
      }

      return {
        success: true,
        data: {
          customerId: stripeCustomerId,
          user: user
        }
      };
    } catch (error) {
      this.logger.error('获取或创建Stripe客户失败:', error);
      return {
        success: false,
        message: 'stripe_customer_get_failed',
        error: error.message
      };
    }
  }

  /**
   * 创建Stripe Payment Method
   * @param {Object} cardData - 银行卡数据
   * @returns {Object} 操作结果
   */
  async createPaymentMethod(cardData) {
    try {
      const paymentMethod = await stripe.paymentMethods.create({
        type: 'card',
        card: {
          number: cardData.card_number,
          exp_month: parseInt(cardData.expiry_month),
          exp_year: parseInt(cardData.expiry_year),
          cvc: cardData.cvv
        },
        billing_details: {
          name: cardData.cardholder_name
        }
      });

      return {
        success: true,
        data: paymentMethod
      };
    } catch (error) {
      this.logger.error('创建Payment Method失败:', error);
      return {
        success: false,
        message: 'payment_method_create_failed',
        error: error.message
      };
    }
  }

  /**
   * 构建UniApp orderInfo对象（公共方法）
   * @param {string} customerId - Stripe客户ID
   * @param {string} ephemeralKey - Ephemeral Key
   * @param {string} paymentIntentClientSecret - Payment Intent Client Secret
   * @param {Object} user - 用户信息
   * @param {Object} billingDetails - 账单详情
   * @returns {Object} orderInfo对象
   */
  buildOrderInfo(customerId, ephemeralKey, paymentIntentClientSecret, user, billingDetails = {}) {
    return {
      // 必填参数
      paymentIntent: paymentIntentClientSecret, // PaymentIntent的client_secret（必填）
      publishKey: STRIPE_PUBLISHABLE_KEY, // Stripe公钥（必填）
      merchantName: 'eSIM Provider', // 商户名称（必填）
      
      // 可选参数（customer与ephemeralKey必须成对出现）
      customer: customerId, // Stripe的Customer对象，用于跟踪多笔收款
      ephemeralKey: ephemeralKey, // Customer Ephemeral Key，用于临时访问Customer
      isAllowDelay: false, // 是否支持延迟支付，默认不支持
      billingDetails: {
        // 银行卡账单信息（可选）
        name: billingDetails.name || user.username,
        email: billingDetails.email || user.email,
        phone: billingDetails.phone || '',
        address: {
          line1: billingDetails.address?.line1 || '',
          line2: billingDetails.address?.line2 || '',
          city: billingDetails.address?.city || '',
          state: billingDetails.address?.state || '',
          postal_code: billingDetails.address?.postal_code || '',
          country: billingDetails.address?.country || 'US'
        }
      }
    };
  }

  /**
   * 创建支付意图（临时支付方式，不保存银行卡）
   * @param {Object} paymentData - 支付数据
   * @returns {Object} 操作结果
   */
  async createPaymentIntent(paymentData) {
    try {
      const {
        userId,
        amount,
        currency,
        description,
        bankCardId,
        billingDetails = {},
        metadata = {}
      } = paymentData;

      // 验证货币
      if (!isValidCurrency(currency)) {
        return {
          success: false,
          message: 'payment_currency_invalid'
        };
      }

      // 验证金额
      if (!amount || amount <= 0) {
        return {
          success: false,
          message: 'payment_amount_invalid'
        };
      }

      // 验证必填的Stripe配置
      if (!STRIPE_PUBLISHABLE_KEY) {
        return {
          success: false,
          message: 'stripe_publishable_key_missing'
        };
      }

      // 获取或创建Stripe客户
      const customerResult = await this.getOrCreateStripeCustomer(userId);
      if (!customerResult.success) {
        return customerResult;
      }

      const { customerId: stripeCustomerId, user } = customerResult.data;

      // 创建Customer Ephemeral Key（customer与ephemeralKey必须成对出现）
      const ephemeralKeyResult = await this.createEphemeralKey(stripeCustomerId);
      if (!ephemeralKeyResult.success) {
        this.logger.error('创建Ephemeral Key失败，无法完成支付订单创建');
        return ephemeralKeyResult;
      }

      // 创建支付意图
      const paymentIntent = await stripe.paymentIntents.create({
        amount: formatAmount(amount),
        currency: currency.toLowerCase(),
        customer: stripeCustomerId,
        description: description,
        metadata: {
          user_id: userId.toString(),
          bank_card_id: bankCardId ? bankCardId.toString() : '',
          platform: STRIPE_CONFIG.customerMetadata.platform,
          payment_type: 'temporary', // 标记为临时支付
          ...metadata
        },
        automatic_payment_methods: {
          enabled: true
        }
      });

      // 生成订单号
      const orderNumber = this.generateOrderNumber();

      // 保存支付订单到数据库
      const orderResult = await executeQuery(
        `INSERT INTO payment_orders (order_number, user_id, bank_card_id, stripe_payment_intent_id, stripe_customer_id, amount, currency, description, status, metadata) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [
          orderNumber,
          userId,
          bankCardId,
          paymentIntent.id,
          stripeCustomerId,
          amount,
          currency,
          description,
          JSON.stringify({ ...metadata, billingDetails, payment_type: 'temporary' })
        ]
      );

      // 构建orderInfo对象
      const orderInfo = this.buildOrderInfo(
        stripeCustomerId,
        ephemeralKeyResult.data.secret,
        paymentIntent.client_secret,
        user,
        billingDetails
      );

      // 最终验证必填参数
      if (!orderInfo.paymentIntent || !orderInfo.publishKey || !orderInfo.merchantName) {
        return {
          success: false,
          message: 'required_payment_parameters_missing',
          error: 'Missing required parameters: paymentIntent, publishKey, or merchantName'
        };
      }

      return {
        success: true,
        message: 'payment_create_success',
        data: {
          ...orderInfo,
          // 额外信息（用于后端处理）
          order_id: orderResult.insertId,
          order_number: orderNumber,
          payment_intent_id: paymentIntent.id,
          amount: amount,
          currency: currency,
          status: 'pending',
          payment_type: 'temporary'
        }
      };
    } catch (error) {
      this.logger.error('创建支付意图失败:', error);
      return {
        success: false,
        message: 'payment_create_failed',
        error: error.message
      };
    }
  }

  /**
   * 使用已保存的银行卡创建支付意图（不需要前端输入卡号）
   * @param {Object} paymentData - 支付数据
   * @returns {Object} 操作结果
   */
  async createPaymentIntentWithSavedCard(paymentData) {
    try {
      const {
        userId,
        bankCardId,
        amount,
        currency,
        description,
        orderId,
        metadata = {}
      } = paymentData;

      // 验证货币
      if (!isValidCurrency(currency)) {
        return {
          success: false,
          message: 'payment_currency_invalid'
        };
      }

      // 验证金额
      if (!amount || amount <= 0) {
        return {
          success: false,
          message: 'payment_amount_invalid'
        };
      }

      // 验证银行卡ID
      if (!bankCardId) {
        return {
          success: false,
          message: 'bank_card_id_required'
        };
      }

      // 验证必填的Stripe配置
      if (!STRIPE_PUBLISHABLE_KEY) {
        return {
          success: false,
          message: 'stripe_publishable_key_missing'
        };
      }

      // 获取或创建Stripe客户
      const customerResult = await this.getOrCreateStripeCustomer(userId);
      if (!customerResult.success) {
        return customerResult;
      }

      const { customerId: stripeCustomerId, user } = customerResult.data;

      // 获取银行卡信息
      const bankCards = await executeQuery(
        'SELECT * FROM bank_cards WHERE id = ? AND user_id = ? AND is_active = 1',
        [bankCardId, userId]
      );

      if (bankCards.length === 0) {
        return {
          success: false,
          message: 'bank_card_not_found'
        };
      }

      const bankCard = bankCards[0];

      // 检查银行卡是否有Stripe Payment Method ID
      let paymentMethodId = bankCard.stripe_payment_method_id;
      
      if (!paymentMethodId) {
        // 如果没有Payment Method ID，说明这是旧数据，需要重新添加银行卡
        return {
          success: false,
          message: 'bank_card_payment_method_missing',
          data: {
            suggestion: 'Please re-add your card to enable saved card payments'
          }
        };
      }

      // 验证Payment Method是否仍然有效
      let paymentMethod;
      try {
        paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);
        if (paymentMethod.customer !== stripeCustomerId) {
          // Payment Method不属于当前客户，需要重新附加
          await stripe.paymentMethods.attach(paymentMethodId, {
            customer: stripeCustomerId
          });
        }
      } catch (error) {
        this.logger.error('Payment Method验证失败:', error);
        return {
          success: false,
          message: 'payment_method_invalid',
          data: {
            error: error.message,
            suggestion: 'Payment method may be expired or invalid. Please re-add your card.'
          }
        };
      }

      // 创建支付意图
      const paymentIntent = await stripe.paymentIntents.create({
        amount: formatAmount(amount),
        currency: currency.toLowerCase(),
        customer: stripeCustomerId,
        payment_method: paymentMethodId,
        description: description,
        confirmation_method: 'automatic',
        confirm: true, // 自动确认支付
        metadata: {
          user_id: userId.toString(),
          bank_card_id: bankCardId.toString(),
          order_id: orderId ? orderId.toString() : '',
          platform: STRIPE_CONFIG.customerMetadata.platform,
          payment_type: 'saved_card', // 标记为已保存银行卡支付
          ...metadata
        }
      });

      // 生成订单号
      const orderNumber = this.generateOrderNumber();

      // 保存支付订单到数据库
      const orderResult = await executeQuery(
        `INSERT INTO payment_orders (order_number, user_id, bank_card_id, stripe_payment_intent_id, stripe_customer_id, amount, currency, description, status, metadata) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderNumber,
          userId,
          bankCardId,
          paymentIntent.id,
          stripeCustomerId,
          amount,
          currency,
          description,
          paymentIntent.status === 'succeeded' ? 'succeeded' : 'processing',
          JSON.stringify({ 
            ...metadata, 
            payment_method_id: paymentMethodId,
            payment_type: 'saved_card',
            order_id: orderId
          })
        ]
      );

      this.logger.info(`已保存银行卡支付创建成功 - 用户ID: ${userId}, 银行卡ID: ${bankCardId}, Payment Method ID: ${paymentMethodId}, 金额: ${amount} ${currency}`);

      return {
        success: true,
        message: 'payment_create_success',
        data: {
          order_id: orderResult.insertId,
          order_number: orderNumber,
          payment_intent_id: paymentIntent.id,
          amount: amount,
          currency: currency,
          status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'processing',
          payment_method: {
            id: paymentMethodId,
            brand: paymentMethod.card.brand,
            last4: paymentMethod.card.last4,
            exp_month: paymentMethod.card.exp_month,
            exp_year: paymentMethod.card.exp_year
          },
          requires_action: paymentIntent.status === 'requires_action',
          client_secret: paymentIntent.client_secret,
          payment_type: 'saved_card'
        }
      };
    } catch (error) {
      this.logger.error('使用已保存银行卡创建支付意图失败:', error);
      return {
        success: false,
        message: 'payment_create_failed',
        error: error.message
      };
    }
  }

  /**
   * 验证支付状态（类似苹果支付的验证逻辑）
   * @param {string} paymentIntentIdOrSecret - 支付意图ID（可能是完整的client_secret或只是payment_intent_id）
   * @returns {Object} 操作结果
   */
  async verifyPaymentStatus(paymentIntentIdOrSecret) {
    try {
      // 提取payment_intent_id（去掉_secret_xxx部分）
      const actualPaymentIntentId = this.extractPaymentIntentId(paymentIntentIdOrSecret);
      
      // 获取支付订单（支持精确匹配和开头匹配）
      let orders = await executeQuery(
        'SELECT * FROM payment_orders WHERE stripe_payment_intent_id = ?',
        [actualPaymentIntentId]
      );

      // 如果精确匹配失败，尝试开头匹配
      if (orders.length === 0) {
        orders = await executeQuery(
          'SELECT * FROM payment_orders WHERE stripe_payment_intent_id LIKE ?',
          [`${actualPaymentIntentId}%`]
        );
      }

      if (orders.length === 0) {
        return {
          success: false,
          message: 'payment_not_found'
        };
      }

      const order = orders[0];

      // 获取Stripe支付意图状态（使用提取的payment_intent_id）
      const paymentIntent = await stripe.paymentIntents.retrieve(actualPaymentIntentId);

      let newStatus;
      let failureReason = null;

      switch (paymentIntent.status) {
        case 'succeeded':
          newStatus = 'succeeded';
          break;
        case 'requires_payment_method':
        case 'requires_confirmation':
        case 'requires_action':
          newStatus = 'processing';
          break;
        case 'canceled':
          newStatus = 'canceled';
          break;
        default:
          newStatus = 'failed';
          failureReason = paymentIntent.last_payment_error?.message || 'Payment failed';
      }

      // 更新支付订单状态
      await executeQuery(
        'UPDATE payment_orders SET status = ?, failure_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
        [newStatus, failureReason, actualPaymentIntentId]
      );

      // 记录支付日志
      await executeQuery(
        'INSERT INTO payment_logs (payment_order_id, event_type, event_data, stripe_event_id) VALUES (?, ?, ?, ?)',
        [
          order.id,
          'payment_verified',
          JSON.stringify({
            payment_intent_status: paymentIntent.status,
            amount_received: paymentIntent.amount_received,
            currency: paymentIntent.currency
          }),
          null
        ]
      );

      return {
        success: true,
        message: 'payment_verify_success',
        data: {
          order_id: order.id,
          order_number: order.order_number,
          status: newStatus,
          amount: order.amount,
          currency: order.currency,
          failure_reason: failureReason,
          payment_intent_status: paymentIntent.status
        }
      };
    } catch (error) {
      this.logger.error('验证支付状态失败:', error);
      return {
        success: false,
        message: 'payment_verify_failed',
        error: error.message
      };
    }
  }

  /**
   * 验证Stripe支付并履约（类似苹果支付的verifyAndFulfillOrder）
   * @param {string} actualPaymentIntentId - 支付意图ID
   * @param {number} orderId - 订单ID
   * @returns {Object} 操作结果
   */
  async verifyAndFulfillStripePayment(actualPaymentIntentId, orderId) {
    try {
      // 首先验证支付状态
      const verifyResult = await this.verifyPaymentStatus(actualPaymentIntentId);
      if (!verifyResult.success) {
        return verifyResult;
      }

      // 检查支付是否成功
      if (verifyResult.data.status !== 'succeeded') {
        return {
          success: false,
          message: 'payment_not_succeeded',
          data: {
            status: verifyResult.data.status,
            failure_reason: verifyResult.data.failure_reason
          }
        };
      }

      // 获取Stripe支付意图状态进行二次确认
      const paymentIntent = await stripe.paymentIntents.retrieve(actualPaymentIntentId);
      if (paymentIntent.status !== 'succeeded') {
        return {
          success: false,
          message: 'stripe_payment_not_succeeded',
          data: {
            payment_intent_status: paymentIntent.status,
            last_payment_error: paymentIntent.last_payment_error
          }
        };
      }

      // 调用订单履约逻辑（类似苹果支付的updateOrderPayStatus）
      const fulfillResult = await this.fulfillOrder(orderId);

      if (fulfillResult.success) {
        // 更新支付订单状态为已完成
        await executeQuery(
          'UPDATE payment_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
          ['succeeded', actualPaymentIntentId]
        );

        // 记录履约日志
        const paymentOrders = await executeQuery(
          'SELECT id FROM payment_orders WHERE stripe_payment_intent_id = ?',
          [actualPaymentIntentId]
        );

        if (paymentOrders.length > 0) {
          await executeQuery(
            'INSERT INTO payment_logs (payment_order_id, event_type, event_data, stripe_event_id) VALUES (?, ?, ?, ?)',
            [
              paymentOrders[0].id,
              'order_fulfilled',
              JSON.stringify({
                order_id: orderId,
                fulfillment_result: fulfillResult.data
              }),
              null
            ]
          );
        }

        return {
          success: true,
          message: 'verify_stripe_payment_success',
          data: fulfillResult.data
        };
      } else {
        return fulfillResult;
      }
    } catch (error) {
      this.logger.error('验证Stripe支付失败:', error);
      return {
        success: false,
        message: 'verify_stripe_payment_failed',
        error: error.message
      };
    }
  }

  /**
   * 使用已保存银行卡完成支付并履约（方式二：前端只需传入用户ID、银行卡ID、订单ID、订单类型）
   * 后端自动完成支付创建、确认、验证和履约流程
   * @param {number} userId - 用户ID
   * @param {number} bankCardId - 银行卡ID
   * @param {number} orderId - 订单ID
   * @param {string} orderType - 订单类型：'sim'（普通订单）或 'topup'（充值订单）
   * @returns {Object} 操作结果
   */
  async payAndFulfillWithSavedCard(userId, bankCardId, orderId, orderType) {
    try {
      // 验证订单类型参数
      if (!orderType || !['sim', 'topup'].includes(orderType)) {
        return {
          success: false,
          message: 'invalid_order_type',
          data: {
            valid_types: ['sim', 'topup']
          }
        };
      }

      // 1. 获取订单信息以确定支付金额
      let orderInfo;
      if (orderType === 'topup') {
        const topupResult = await this.getTopupById(orderId);
        if (!topupResult.success) {
          return {
            success: false,
            message: 'topup_not_found',
            data: null
          };
        }
        orderInfo = topupResult.data;
      } else {
        const orderResult = await this.getOrderById(orderId);
        if (!orderResult.success) {
          return {
            success: false,
            message: 'order_not_found',
            data: null
          };
        }
        orderInfo = orderResult.data;
      }

      // 2. 使用已保存银行卡创建支付意图（基于Payment Method ID）
      const paymentData = {
        userId: userId,
        bankCardId: bankCardId,
        amount: orderInfo.amount || orderInfo.price,
        currency: orderInfo.currency || 'USD',
        description: `${orderType === 'topup' ? '充值' : 'eSIM'}订单支付 - 订单ID: ${orderId}`,
        orderId: orderId,
        metadata: {
          order_type: orderType,
          order_id: orderId.toString()
        }
      };

      const createResult = await this.createPaymentIntentWithSavedCard(paymentData);
      if (!createResult.success) {
        return createResult;
      }

      const paymentIntentId = createResult.data.payment_intent_id;
      const paymentStatus = createResult.data.status;

      // 3. 检查支付状态，如果已经是succeeded则直接进行履约
      if (paymentStatus === 'succeeded') {
        // 支付已成功，直接进行履约
        let fulfillResult;
        if (orderType === 'topup') {
          fulfillResult = await this.orderService.updateTopupPayStatus(orderId);
        } else {
          fulfillResult = await this.orderService.updateOrderPayStatus(orderId);
        }

        if (fulfillResult.success) {
          this.logger.info(`已保存银行卡支付并履约成功 - 用户ID: ${userId}, 银行卡ID: ${bankCardId}, 订单ID: ${orderId}, 类型: ${orderType}, 支付ID: ${paymentIntentId}`);
          
          return {
            success: true,
            message: 'saved_card_payment_and_fulfill_success',
            data: {
              userId: userId,
              bankCardId: bankCardId,
              orderId: orderId,
              orderType: orderType,
              payment_intent_id: paymentIntentId,
              payment_status: 'succeeded',
              fulfillResult: fulfillResult.data
            }
          };
        } else {
          return {
            success: false,
            message: 'fulfill_order_failed',
            data: {
              userId: userId,
              bankCardId: bankCardId,
              orderId: orderId,
              orderType: orderType,
              payment_intent_id: paymentIntentId,
              fulfillError: fulfillResult.message
            }
          };
        }
      } else if (paymentStatus === 'requires_action') {
        // 需要额外验证（如3D Secure），返回client_secret供前端处理
        return {
          success: false,
          message: 'payment_requires_action',
          data: {
            payment_intent_id: paymentIntentId,
            client_secret: createResult.data.client_secret,
            requires_action: true,
            userId: userId,
            bankCardId: bankCardId,
            orderId: orderId,
            orderType: orderType
          }
        };
      } else {
        // 其他状态，尝试确认支付
        try {
          await stripe.paymentIntents.confirm(paymentIntentId);
        } catch (confirmError) {
          this.logger.error('确认支付失败:', confirmError);
          return {
            success: false,
            message: 'payment_confirm_failed',
            data: {
              payment_intent_id: paymentIntentId,
              error: confirmError.message,
              userId: userId,
              bankCardId: bankCardId,
              orderId: orderId,
              orderType: orderType
            }
          };
        }

        // 4. 验证支付状态
        const verifyResult = await this.verifyPaymentStatus(paymentIntentId);
        if (!verifyResult.success) {
          return verifyResult;
        }

        // 5. 检查支付是否成功
        if (verifyResult.data.status !== 'succeeded') {
          return {
            success: false,
            message: 'payment_not_succeeded',
            data: {
              status: verifyResult.data.status,
              failure_reason: verifyResult.data.failure_reason,
              payment_intent_id: paymentIntentId,
              userId: userId,
              bankCardId: bankCardId,
              orderId: orderId,
              orderType: orderType
            }
          };
        }

        // 6. 根据订单类型直接调用苹果支付的方法（复用操作订单和充值套餐表的逻辑）
        let fulfillResult;
        if (orderType === 'topup') {
          // 充值订单：直接调用苹果支付的充值履约逻辑
          fulfillResult = await this.orderService.updateTopupPayStatus(orderId);
        } else {
          // 普通订单：直接调用苹果支付的普通订单履约逻辑
          fulfillResult = await this.orderService.updateOrderPayStatus(orderId);
        }

        if (fulfillResult.success) {
          // 更新支付订单状态为已完成
          await executeQuery(
            'UPDATE payment_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
            ['succeeded', paymentIntentId]
          );

          this.logger.info(`已保存银行卡支付并履约成功 - 用户ID: ${userId}, 银行卡ID: ${bankCardId}, 订单ID: ${orderId}, 类型: ${orderType}, 支付ID: ${paymentIntentId}`);
          
          return {
            success: true,
            message: 'saved_card_payment_and_fulfill_success',
            data: {
              userId: userId,
              bankCardId: bankCardId,
              orderId: orderId,
              orderType: orderType,
              payment_intent_id: paymentIntentId,
              payment_status: 'succeeded',
              fulfillResult: fulfillResult.data
            }
          };
        } else {
          return {
            success: false,
            message: 'fulfill_order_failed',
            data: {
              userId: userId,
              bankCardId: bankCardId,
              orderId: orderId,
              orderType: orderType,
              payment_intent_id: paymentIntentId,
              fulfillError: fulfillResult.message
            }
          };
        }
      }
    } catch (error) {
      this.logger.error('已保存银行卡支付并履约失败:', error);
      return {
        success: false,
        message: 'saved_card_payment_and_fulfill_failed',
        error: error.message
      };
    }
  }

  /**
   * 合并验证Stripe支付并履约（支持普通订单和充值套餐）
   * 根据订单类型参数调用相应的履约逻辑，与苹果支付验证接口返回数据格式保持一致
   * @param {string} paymentIntentId - 支付意图ID
   * @param {number} orderId - 订单ID
   * @param {string} orderType - 订单类型：'sim'（普通订单）或 'topup'（充值订单）
   * @returns {Object} 操作结果
   */
  async verifyAndFulfillStripePaymentMerged(paymentIntentId, orderId, orderType) {
    try {
      // 验证订单类型参数
      if (!orderType || !['sim', 'topup'].includes(orderType)) {
        return {
          success: false,
          message: 'invalid_order_type',
          data: {
            valid_types: ['sim', 'topup']
          }
        };
      }

      // 提取payment_intent_id（去掉_secret_xxx部分）
      const actualPaymentIntentId = this.extractPaymentIntentId(paymentIntentId);

      // 首先验证支付状态
      const verifyResult = await this.verifyPaymentStatus(paymentIntentId);
      if (!verifyResult.success) {
        return verifyResult;
      }

      // 检查支付是否成功
      if (verifyResult.data.status !== 'succeeded') {
        return {
          success: false,
          message: 'payment_not_succeeded',
          data: {
            status: verifyResult.data.status,
            failure_reason: verifyResult.data.failure_reason
          }
        };
      }

      // 获取Stripe支付意图状态进行二次确认
      const paymentIntent = await stripe.paymentIntents.retrieve(actualPaymentIntentId);
      if (paymentIntent.status !== 'succeeded') {
        return {
          success: false,
          message: 'stripe_payment_not_succeeded',
          data: {
            payment_intent_status: paymentIntent.status,
            last_payment_error: paymentIntent.last_payment_error
          }
        };
      }

      // 幂等性检查：检查订单是否已经处理过
      const idempotencyCheck = await this.checkOrderFulfillmentStatus(orderId, orderType);
      if (idempotencyCheck.alreadyFulfilled) {
        this.logger.info(`订单已履约，直接返回成功 - 订单ID: ${orderId}, 类型: ${orderType}`);
        return {
          success: true,
          message: 'order_already_fulfilled',
          data: idempotencyCheck.orderData
        };
      }

      // 重试机制：最多重试3次
      const maxRetries = 3;
      let lastError = null;
      let fulfillResult = null;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          this.logger.info(`尝试履约订单 - 订单ID: ${orderId}, 类型: ${orderType}, 尝试次数: ${attempt}/${maxRetries}`);

          // 根据订单类型调用履约逻辑
          if (orderType === 'topup') {
            // 充值订单：直接调用苹果支付的充值履约逻辑
            fulfillResult = await this.orderService.updateTopupPayStatus(orderId);
          } else {
            // 普通订单：直接调用苹果支付的普通订单履约逻辑
            fulfillResult = await this.orderService.updateOrderPayStatus(orderId);
          }

          if (fulfillResult.success) {
            // 履约成功，更新支付订单状态
            await executeQuery(
              'UPDATE payment_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
              ['succeeded', actualPaymentIntentId]
            );

            // 记录履约日志
            const paymentOrders = await executeQuery(
              'SELECT id FROM payment_orders WHERE stripe_payment_intent_id = ?',
              [actualPaymentIntentId]
            );

            if (paymentOrders.length > 0) {
              await executeQuery(
                'INSERT INTO payment_logs (payment_order_id, event_type, event_data, stripe_event_id) VALUES (?, ?, ?, ?)',
                [
                  paymentOrders[0].id,
                  'order_fulfilled',
                  JSON.stringify({
                    order_id: orderId,
                    order_type: orderType,
                    fulfillment_result: fulfillResult.data,
                    retry_count: attempt - 1
                  }),
                  null
                ]
              );
            }

            // 如果之前有失败记录，标记为已解决
            await this.markFulfillmentFailureAsResolved(actualPaymentIntentId, orderId, orderType);

            this.logger.info(`订单履约成功 - 订单ID: ${orderId}, 类型: ${orderType}, 尝试次数: ${attempt}`);
            return {
              success: true,
              message: 'verify_stripe_payment_success',
              data: fulfillResult.data
            };
          } else {
            // 履约失败，记录错误
            lastError = fulfillResult;
            this.logger.warn(`订单履约失败 - 订单ID: ${orderId}, 类型: ${orderType}, 尝试次数: ${attempt}, 错误: ${fulfillResult.message}`);

            // 如果不是最后一次尝试，等待后重试（指数退避）
            if (attempt < maxRetries) {
              const waitTime = 1000 * attempt; // 1秒、2秒、3秒
              this.logger.info(`等待 ${waitTime}ms 后重试...`);
              await this.sleep(waitTime);
            }
          }
        } catch (error) {
          // 捕获异常
          lastError = error;
          this.logger.error(`订单履约异常 - 订单ID: ${orderId}, 类型: ${orderType}, 尝试次数: ${attempt}`, error);

          // 如果不是最后一次尝试，等待后重试
          if (attempt < maxRetries) {
            const waitTime = 1000 * attempt;
            await this.sleep(waitTime);
          }
        }
      }

      // 所有重试都失败，记录到失败表
      this.logger.error(`订单履约最终失败 - 订单ID: ${orderId}, 类型: ${orderType}, 已重试 ${maxRetries} 次`);
      await this.recordFailedFulfillment(
        actualPaymentIntentId,
        orderId,
        orderType,
        lastError,
        maxRetries
      );

      return {
        success: false,
        message: 'fulfill_failed_after_retries',
        data: {
          order_id: orderId,
          order_type: orderType,
          retry_count: maxRetries,
          error: lastError?.message || lastError?.error || 'Unknown error'
        }
      };
    } catch (error) {
      this.logger.error('验证Stripe支付失败:', error);
      
      // 记录异常到失败表
      const actualPaymentIntentId = this.extractPaymentIntentId(paymentIntentId);
      await this.recordFailedFulfillment(
        actualPaymentIntentId,
        orderId,
        orderType,
        error,
        0
      );

      return {
        success: false,
        message: 'verify_stripe_payment_failed',
        error: error.message
      };
    }
  }


  /**
   * 获取订单信息
   * @param {number} orderId - 订单ID
   * @returns {Object} 订单信息
   */
  async getOrderById(orderId) {
    try {
      const query = `
        SELECT 
          o.*, u.username, u.email,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM orders o 
        LEFT JOIN users u ON o.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = o.package_id
        WHERE o.id = ?
      `;
      const result = await executeQuery(query, [orderId]);
      
      if (result.length > 0) {
        const order = result[0];
        
        // 获取SIM卡信息
        const sims = await this.getOrderSims(orderId);
        order.sims = sims;
        
        // 解析JSON字段（参考苹果支付逻辑）
        if (order.installation_guides) {
          order.installation_guides = JSON.parse(order.installation_guides);
        }
        
        order.discount_rate = order.package_discount_rate ? parseFloat(order.package_discount_rate) : null;
        order.discounted_price = order.package_discounted_price ? parseFloat(order.package_discounted_price) : null;

        return {
          success: true,
          message: 'get_order_success',
          data: order
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取订单信息失败:', error);
      return {
        success: false,
        message: 'get_order_failed',
        data: null
      };
    }
  }

  /**
   * 获取充值订单信息
   * @param {number} topupId - 充值订单ID
   * @returns {Object} 充值订单信息
   */
  async getTopupById(topupId) {
    try {
      const query = `
        SELECT 
          t.*, u.username, u.email,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM sim_topups t 
        LEFT JOIN users u ON t.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = t.package_id
        WHERE t.id = ?
      `;
      const result = await executeQuery(query, [topupId]);
      
      if (result.length > 0) {
        const topup = result[0];
        
        // 解析JSON字段（参考苹果支付逻辑）
        if (topup.installation_guides) {
          topup.installation_guides = JSON.parse(topup.installation_guides);
        }
        
        topup.discount_rate = topup.package_discount_rate ? parseFloat(topup.package_discount_rate) : null;
        topup.discounted_price = topup.package_discounted_price ? parseFloat(topup.package_discounted_price) : null;

        return {
          success: true,
          message: 'get_topup_success',
          data: topup
        };
      } else {
        return {
          success: false,
          message: 'topup_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取充值订单信息失败:', error);
      return {
        success: false,
        message: 'get_topup_failed',
        data: null
      };
    }
  }

  /**
   * 获取订单SIM卡信息（参考苹果支付逻辑）
   * @param {number} orderId - 订单ID
   * @returns {Array} SIM卡信息
   */
  async getOrderSims(orderId) {
    try {
      const query = 'SELECT * FROM sims WHERE order_id = ?';
      const result = await executeQuery(query, [orderId]);
      
      // 处理每个SIM卡的JSON字段（参考苹果支付逻辑）
      for (let sim of result) {
        if (sim.apn) {
          sim.apn = JSON.parse(sim.apn);
        }
      }
      
      return result;
    } catch (error) {
      this.logger.error('获取订单SIM卡信息失败:', error);
      return [];
    }
  }


  /**
   * 获取支付订单详情
   * @param {number} userId - 用户ID
   * @param {number} orderId - 订单ID
   * @returns {Object} 操作结果
   */
  async getPaymentOrder(userId, orderId) {
    try {
      const orders = await executeQuery(
        `SELECT po.*, bc.card_name, bc.card_brand, bc.last_four_digits 
         FROM payment_orders po 
         LEFT JOIN bank_cards bc ON po.bank_card_id = bc.id 
         WHERE po.id = ? AND po.user_id = ?`,
        [orderId, userId]
      );

      if (orders.length === 0) {
        return {
          success: false,
          message: 'payment_not_found'
        };
      }

      return {
        success: true,
        message: 'payment_get_success',
        data: orders[0]
      };
    } catch (error) {
      this.logger.error('获取支付订单详情失败:', error);
      return {
        success: false,
        message: 'payment_get_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取用户支付订单列表
   * @param {number} userId - 用户ID
   * @param {Object} options - 查询选项
   * @returns {Object} 操作结果
   */
  async getPaymentOrders(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status } = options;
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE po.user_id = ?';
      let params = [userId];

      if (status) {
        whereClause += ' AND po.status = ?';
        params.push(status);
      }

      const orders = await executeQuery(
        `SELECT po.*, bc.card_name, bc.card_brand, bc.last_four_digits 
         FROM payment_orders po 
         LEFT JOIN bank_cards bc ON po.bank_card_id = bc.id 
         ${whereClause}
         ORDER BY po.created_at DESC 
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      // 获取总数
      const countResult = await executeQuery(
        `SELECT COUNT(*) as total FROM payment_orders po ${whereClause}`,
        params
      );

      return {
        success: true,
        message: 'payment_list_success',
        data: {
          orders,
          pagination: {
            page,
            limit,
            total: countResult[0].total,
            pages: Math.ceil(countResult[0].total / limit)
          }
        }
      };
    } catch (error) {
      this.logger.error('获取支付订单列表失败:', error);
      return {
        success: false,
        message: 'payment_list_failed',
        error: error.message
      };
    }
  }

  /**
   * 处理Stripe Webhook
   * @param {Object} event - Stripe事件
   * @returns {Object} 操作结果
   */
  async handleStripeWebhook(event) {
    try {
      const { type, data } = event;

      switch (type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentIntentSucceeded(data.object);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentIntentFailed(data.object);
          break;
        case 'payment_intent.canceled':
          await this.handlePaymentIntentCanceled(data.object);
          break;
        default:
          this.logger.warn(`未处理的Stripe事件类型: ${type}`);
      }

      // 记录Webhook日志
      const orders = await executeQuery(
        'SELECT id FROM payment_orders WHERE stripe_payment_intent_id = ?',
        [data.object.id]
      );

      if (orders.length > 0) {
        await executeQuery(
          'INSERT INTO payment_logs (payment_order_id, event_type, event_data, stripe_event_id) VALUES (?, ?, ?, ?)',
          [
            orders[0].id,
            type,
            JSON.stringify(data.object),
            event.id
          ]
        );
      }

      return {
        success: true,
        message: 'stripe_webhook_processed'
      };
    } catch (error) {
      this.logger.error('处理Stripe Webhook失败:', error);
      return {
        success: false,
        message: 'stripe_webhook_failed',
        error: error.message
      };
    }
  }

  /**
   * 处理支付成功事件
   * @param {Object} paymentIntent - 支付意图对象
   */
  async handlePaymentIntentSucceeded(paymentIntent) {
    await executeQuery(
      'UPDATE payment_orders SET status = "succeeded", updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
      [paymentIntent.id]
    );
  }

  /**
   * 处理支付失败事件
   * @param {Object} paymentIntent - 支付意图对象
   */
  async handlePaymentIntentFailed(paymentIntent) {
    const failureReason = paymentIntent.last_payment_error?.message || 'Payment failed';
    await executeQuery(
      'UPDATE payment_orders SET status = "failed", failure_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
      [failureReason, paymentIntent.id]
    );
  }

  /**
   * 处理支付取消事件
   * @param {Object} paymentIntent - 支付意图对象
   */
  async handlePaymentIntentCanceled(paymentIntent) {
    await executeQuery(
      'UPDATE payment_orders SET status = "canceled", updated_at = CURRENT_TIMESTAMP WHERE stripe_payment_intent_id = ?',
      [paymentIntent.id]
    );
  }

  /**
   * 检查订单是否已经履约（幂等性检查）
   * @param {number} orderId - 订单ID
   * @param {string} orderType - 订单类型：'sim' 或 'topup'
   * @returns {Promise<Object>} 检查结果
   */
  async checkOrderFulfillmentStatus(orderId, orderType) {
    try {
      if (orderType === 'topup') {
        // 检查充值订单
        const topupResult = await this.orderService.getTopupById(orderId);
        if (topupResult.success && topupResult.data && topupResult.data.status === 'completed') {
          return {
            alreadyFulfilled: true,
            orderData: topupResult.data
          };
        }
      } else {
        // 检查普通订单
        const orderResult = await this.orderService.getOrderById(orderId);
        if (orderResult.success && orderResult.data && orderResult.data.status === 'completed') {
          return {
            alreadyFulfilled: true,
            orderData: orderResult.data
          };
        }
      }
      return {
        alreadyFulfilled: false,
        orderData: null
      };
    } catch (error) {
      this.logger.error('检查订单履约状态失败:', error);
      return {
        alreadyFulfilled: false,
        orderData: null
      };
    }
  }

  /**
   * 记录履约失败到数据库
   * @param {string} paymentIntentId - Stripe支付意图ID
   * @param {number} orderId - 订单ID
   * @param {string} orderType - 订单类型：'sim' 或 'topup'
   * @param {Error|Object} error - 错误对象
   * @param {number} retryCount - 重试次数
   * @returns {Promise<void>}
   */
  async recordFailedFulfillment(paymentIntentId, orderId, orderType, error, retryCount) {
    try {
      const errorMessage = error?.message || error?.error || String(error) || 'Unknown error';
      const errorStack = error?.stack || null;

      // 检查是否已存在失败记录
      const existingFailures = await executeQuery(
        'SELECT id, retry_count FROM fulfillment_failures WHERE payment_intent_id = ? AND order_id = ? AND order_type = ?',
        [paymentIntentId, orderId, orderType]
      );

      if (existingFailures.length > 0) {
        // 更新现有记录
        await executeQuery(
          `UPDATE fulfillment_failures 
           SET error_message = ?, error_stack = ?, retry_count = ?, status = 'pending', updated_at = CURRENT_TIMESTAMP 
           WHERE id = ?`,
          [errorMessage, errorStack, retryCount, existingFailures[0].id]
        );
        this.logger.info(`更新履约失败记录 - 记录ID: ${existingFailures[0].id}, 重试次数: ${retryCount}`);
      } else {
        // 插入新记录
        const result = await executeQuery(
          `INSERT INTO fulfillment_failures 
           (payment_intent_id, order_id, order_type, error_message, error_stack, retry_count, status) 
           VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
          [paymentIntentId, orderId, orderType, errorMessage, errorStack, retryCount]
        );
        this.logger.warn(`记录履约失败 - 记录ID: ${result.insertId}, 订单ID: ${orderId}, 类型: ${orderType}`);
      }

      // 发送告警通知（可以在这里集成告警系统）
      this.logger.error(`履约失败告警 - 支付ID: ${paymentIntentId}, 订单ID: ${orderId}, 类型: ${orderType}, 错误: ${errorMessage}`);
    } catch (dbError) {
      this.logger.error('记录履约失败到数据库时出错:', dbError);
    }
  }

  /**
   * 标记履约失败记录为已解决
   * @param {string} paymentIntentId - Stripe支付意图ID
   * @param {number} orderId - 订单ID
   * @param {string} orderType - 订单类型：'sim' 或 'topup'
   * @returns {Promise<void>}
   */
  async markFulfillmentFailureAsResolved(paymentIntentId, orderId, orderType) {
    try {
      await executeQuery(
        `UPDATE fulfillment_failures 
         SET status = 'resolved', resolved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
         WHERE payment_intent_id = ? AND order_id = ? AND order_type = ? AND status = 'pending'`,
        [paymentIntentId, orderId, orderType]
      );
    } catch (error) {
      this.logger.error('标记履约失败为已解决时出错:', error);
    }
  }

  /**
   * 延迟函数（用于重试等待）
   * @param {number} ms - 延迟毫秒数
   * @returns {Promise<void>}
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = PaymentService;
