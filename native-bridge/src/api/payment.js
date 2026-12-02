// 支付相关API接口
import request from './request.js'

/**
 * 添加银行卡
 * @param {number} userId - 用户ID
 * @param {Object} cardData - 银行卡数据
 * @returns {Promise}
 */
export const addBankCard = async (userId, cardData) => {
  let res = await request.post('/payment/bank-cards', {
    userId,
    card_name: cardData.cardName,
    card_number: cardData.cardNumber.replace(/\s/g, ''), // 移除空格
    cardholder_name: cardData.cardholderName,
    expiry_month: cardData.expiryDate.split('/')[0],
    expiry_year: cardData.expiryDate.split('/')[1],
    cvv: cardData.cvv
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 获取银行卡列表
 * @returns {Promise}
 */
export const getBankCards = async () => {
  let res = await request.get('/payment/bank-cards')
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 获取银行卡详情
 * @param {number} cardId - 银行卡ID
 * @returns {Promise}
 */
export const getBankCardDetail = async (cardId) => {
  let res = await request.get(`/payment/bank-cards/${cardId}`)
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 设置默认银行卡
 * @param {number} cardId - 银行卡ID
 * @returns {Promise}
 */
export const setDefaultBankCard = async (cardId) => {
  let res = await request.put(`/payment/bank-cards/${cardId}/default`)
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 删除银行卡
 * @param {string} userId - 用户ID
 * @param {number} cardId - 银行卡ID
 * @returns {Promise}
 */
export const deleteBankCard = async (userId, cardId) => {
  let res = await request.delete(`/payment/bank-cards/${userId}/${cardId}`)
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 创建支付订单
 * @param {Object} paymentData - 支付数据
 * @returns {Promise}
 */
export const createPaymentOrder = async (paymentData) => {
  let res = await request.post('/payment/payments', {
    userId: paymentData.userId,
    amount: paymentData.amount,
    currency: paymentData.currency || 'USD',
    description: paymentData.description,
    bankCardId: paymentData.bankCardId,
    billingDetails: paymentData.billingDetails || {
      name: paymentData.billingDetails?.name || '',
      email: paymentData.billingDetails?.email || '',
      phone: paymentData.billingDetails?.phone || '',
      address: paymentData.billingDetails?.address || {
        line1: '',
        city: '',
        state: '',
        postal_code: '',
        country: ''
      }
    },
    metadata: paymentData.metadata || {}
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 确认支付
 * @param {string} paymentIntentId - Stripe支付意图ID
 * @returns {Promise}
 */
export const confirmPayment = async (paymentIntentId) => {
  let res = await request.post('/payment/payments/confirm', {
    payment_intent_id: paymentIntentId
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 获取支付订单列表
 * @param {Object} params - 查询参数
 * @returns {Promise}
 */
export const getPaymentOrders = async (params = {}) => {
  let res = await request.get('/payment/payments', {
    params: {
      page: params.page || 1,
      limit: params.limit || 10,
      status: params.status
    }
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 获取支付订单详情
 * @param {number} orderId - 订单ID
 * @returns {Promise}
 */
export const getPaymentOrderDetail = async (orderId) => {
  let res = await request.get(`/payment/payments/${orderId}`)
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 获取支付状态
 * @param {number} orderId - 订单ID
 * @returns {Promise}
 */
export const getPaymentStatus = async (orderId) => {
  let res = await request.get(`/payment/payments/${orderId}/status`)
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 使用已保存的银行卡创建支付
 * @param {Object} paymentData - 支付数据
 * @returns {Promise}
 */
export const createPaymentWithSavedCard = async (paymentData) => {
  let res = await request.post('/payment/payments/saved-card', {
    bankCardId: paymentData.bankCardId,
    amount: paymentData.amount,
    currency: paymentData.currency || 'USD',
    description: paymentData.description,
    orderId: paymentData.orderId,
    metadata: paymentData.metadata || {}
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 验证支付状态
 * @param {string} paymentIntentId - Stripe支付意图ID
 * @returns {Promise}
 */
export const verifyPaymentStatus = async (paymentIntentId) => {
  let res = await request.post('/payment/payments/verify-status', {
    payment_intent_id: paymentIntentId
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 验证并履约订单
 * @param {string} paymentIntentId - Stripe支付意图ID
 * @param {number} orderId - 订单ID
 * @returns {Promise}
 */
export const verifyAndFulfillOrder = async (paymentIntentId, orderId) => {
  let res = await request.post('/payment/payments/verify', {
    payment_intent_id: paymentIntentId,
    orderId: orderId
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 合并验证并履约订单（推荐使用）
 * @param {string} paymentIntentId - Stripe支付意图ID
 * @param {number} orderId - 订单ID
 * @param {string} orderType - 订单类型 ('sim' 或 'topup')
 * @returns {Promise}
 */
export const verifyMergedOrder = async (paymentIntentId, orderId, orderType) => {
  let res = await request.post('/payment/payments/verify-merged', {
    payment_intent_id: paymentIntentId,
    orderId: orderId,
    orderType: orderType
  })
  if (res.success) {
    return res.data
  }
  return res
}

/**
 * 使用已保存银行卡完成支付并履约（方式二：推荐使用）
 * @param {number} bankCardId - 已保存的银行卡ID
 * @param {number} orderId - 订单ID
 * @param {string} orderType - 订单类型 ('sim' 或 'topup')
 * @returns {Promise}
 */
export const payWithSavedCard = async (bankCardId, orderId, orderType) => {
  let res = await request.post('/payment/payments/pay-with-saved-card', {
    bankCardId: bankCardId,
    orderId: orderId,
    orderType: orderType
  })
  if (res.success) {
    return res.data
  }
  return res
}
