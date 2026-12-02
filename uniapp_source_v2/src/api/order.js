import { get, post, put, del } from './request.js'

/**
 * 订单管理API
 */

/**
 * 创建订单
 * @param {Object} orderData - 订单数据
 * @param {number} orderData.userId - 用户ID
 * @param {string} orderData.packageId - 套餐ID
 * @param {number} orderData.quantity - 购买数量，默认为1
 * @param {string} orderData.description - 订单描述
 * @returns {Promise} API响应
 */
export const createOrder = async (orderData) => {
  try {
    const response = await post('/airalo/orders', orderData)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('创建订单失败:', error)
    return {
      success: false,
      message: '创建订单失败',
      data: null
    }
  }
}

/**
 * 验证订单
 * @param {Object} payload - 验证数据
 * @param {string} payload.receipt - 支付收据
 * @param {number} payload.orderId - 订单ID
 * @returns {Promise} API响应
 */
export const verifyOrder = async ({ receipt, orderId }) => {
  try {
    const response = await post('/airalo/orders/verify', { receipt, orderId })
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('验证订单失败:', error)
    return {
      success: false,
      message: '验证订单失败',
      data: null
    }
  }
}


export const createTopupOrder = async (orderData) => {
  try {
    const response = await post('/airalo/topups', orderData)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('创建充值订单失败:', error)
    return {
      success: false,
      message: '创建充值订单失败',
      data: null
    }
  }
}

/**
 * 验证充值订单
 * @param {Object} payload - 验证数据
 * @param {string} payload.receipt - 支付收据
 * @param {number} payload.topupId - 充值订单ID
 * @returns {Promise} API响应
 */
export const verifyTopupOrder = async ({ receipt, topupId }) => {
  try {
    const response = await post('/airalo/topups/verify', { receipt, topupId })
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('验证充值订单失败:', error)
    return {
      success: false,
      message: '验证充值订单失败',
      data: null
    }
  }
}

/**
 * 获取订单详情
 * @param {number} orderId - 订单ID
 * @returns {Promise} API响应
 */
export const getOrderDetail = async (orderId) => {
  try {
    const response = await get(`/airalo/orders/${orderId}`)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取订单详情失败:', error)
    return {
      success: false,
      message: '获取订单详情失败',
      data: null
    }
  }
}

/**
 * 根据订单编号获取订单
 * @param {string} orderCode - 订单编号
 * @returns {Promise} API响应
 */
export const getOrderByCode = async (orderCode) => {
  try {
    const response = await get(`/airalo/orders/code/${orderCode}`)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('根据订单编号获取订单失败:', error)
    return {
      success: false,
      message: '根据订单编号获取订单失败',
      data: null
    }
  }
}

/**
 * 获取用户订单列表
 * @param {number} userId - 用户ID
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码，默认为1
 * @param {number} params.limit - 每页数量，默认为10
 * @param {string} params.status - 订单状态筛选 (pending, processing, completed, failed, cancelled)
 * @param {boolean} params.isArchived - 是否归档 (true/false)
 * @returns {Promise} API响应
 */
export const getUserOrders = async (userId, params = {}) => {
  try {
    const response = await get(`/airalo/users/${userId}/orders`, params)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取用户订单列表失败:', error)
    return {
      success: false,
      message: '获取用户订单列表失败',
      data: null
    }
  }
}

export const getUserOrdersByUserId = async (userId) => {
  try {
    const response = await get(`/airalo/users/${userId}/orders-with-detail`)
    if (response.success) {
      return response.data
    }
    return response
  }
  catch (error) {
    console.error('获取用户订单列表失败:', error)
    return {
      success: false,
      message: '获取用户订单列表失败',
      data: null
    }
  }
}

/**
 * 获取所有订单列表（管理员）
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码，默认为1
 * @param {number} params.limit - 每页数量，默认为10
 * @param {string} params.status - 订单状态筛选
 * @param {boolean} params.isArchived - 是否归档 (true/false)
 * @param {number} params.userId - 用户ID筛选
 * @returns {Promise} API响应
 */
export const getAllOrders = async (params = {}) => {
  try {
    const response = await get('/airalo/orders', params)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取所有订单列表失败:', error)
    return {
      success: false,
      message: '获取所有订单列表失败',
      data: null
    }
  }
}

/**
 * 更新订单状态
 * @param {number} orderId - 订单ID
 * @param {string} status - 订单状态 (pending, processing, completed, failed, cancelled)
 * @param {string} type - 订单类型 (sim, topup)，默认为 'sim'
 * @returns {Promise} API响应
 */
export const updateOrderStatus = async (orderId, status, type) => {
  try {
    type = type ? type : 'sim';
    const response = await put(`/airalo/orders/${orderId}/status`, { status, type })
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('更新订单状态失败:', error)
    return {
      success: false,
      message: '更新订单状态失败',
      data: null
    }
  }
}

/**
 * 归档订单
 * @param {number} orderId - 订单ID
 * @returns {Promise} API响应
 */
export const archiveOrder = async (orderId) => {
  try {
    const response = await put(`/airalo/orders/${orderId}/archive`)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('归档订单失败:', error)
    return {
      success: false,
      message: '归档订单失败',
      data: null
    }
  }
}

/**
 * 取消归档订单
 * @param {number} orderId - 订单ID
 * @returns {Promise} API响应
 */
export const unarchiveOrder = async (orderId) => {
  try {
    const response = await put(`/airalo/orders/${orderId}/unarchive`)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('取消归档订单失败:', error)
    return {
      success: false,
      message: '取消归档订单失败',
      data: null
    }
  }
}

/**
 * 删除订单
 * @param {number} orderId - 订单ID
 * @param {string} type - 订单类型 (sim, topup)，默认为 'sim'
 * @returns {Promise} API响应
 */
export const deleteOrder = async (orderId, type) => {
  try {
    type = type ? type : 'sim';
    const response = await del(`/airalo/orders/${orderId}?type=${type}`)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('删除订单失败:', error)
    return {
      success: false,
      message: '删除订单失败',
      data: null
    }
  }
}


export const getSimUsage = async (iccid) => {
  try {
    const response = await get(`/airalo/sim/${iccid}/usage`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取运营商套餐使用情况失败:', error)
    return {
      success: false,
      message: '获取运营商套餐使用情况失败',
      data: null
    }
  }
}

/**
 * 订单状态枚举
 */
export const ORDER_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
}

/**
 * 订单状态中文映射
 */
export const ORDER_STATUS_TEXT = {
  [ORDER_STATUS.PENDING]: '待支付',
  [ORDER_STATUS.PROCESSING]: '处理中',
  [ORDER_STATUS.COMPLETED]: '已完成',
  [ORDER_STATUS.FAILED]: '失败',
  [ORDER_STATUS.CANCELLED]: '已取消'
}

/**
 * 获取订单状态文本
 * @param {string} status - 订单状态
 * @returns {string} 状态文本
 */
export const getOrderStatusText = (status) => {
  return ORDER_STATUS_TEXT[status] || status
}

/**
 * 格式化订单数据
 * @param {Object} order - 订单数据
 * @returns {Object} 格式化后的订单数据
 */
export const formatOrder = (order) => {
  return {
    ...order,
    statusText: getOrderStatusText(order.status),
    formattedPrice: `$${order.price}`,
    formattedNetPrice: `$${order.net_price}`,
    formattedCreatedAt: new Date(order.created_at).toLocaleString(),
    formattedUpdatedAt: new Date(order.updated_at).toLocaleString()
  }
}

/**
 * 格式化订单列表
 * @param {Array} orders - 订单列表
 * @returns {Array} 格式化后的订单列表
 */
export const formatOrderList = (orders) => {
  return orders.map(order => formatOrder(order))
}

/**
 * 获取全局折扣
 * @returns {Promise} API响应
 */
export const getGlobalDiscount = async () => {
  try {
    const response = await get('/global-discount')
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取全局折扣失败:', error)
    return {
      success: false,
      message: '获取全局折扣失败',
      data: null
    }
  }
}

/**
 * 检查用户是否存在订单
 * @param {number} userId - 用户ID
 * @returns {Promise} API响应，包含 hasorders 字段
 */
export const checkUserHasOrders = async (userId) => {
  try {
    const response = await get(`/airalo/users/${userId}/orders/exists`)
    if (response.success) {
      return response.data
    }
    return response
  } catch (error) {
    console.error('检查用户订单失败:', error)
    return {
      success: false,
      message: '检查用户订单失败',
      data: null
    }
  }
}

export default {
  createOrder,
  createTopupOrder,
  verifyTopupOrder,
  getOrderDetail,
  getOrderByCode,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  archiveOrder,
  unarchiveOrder,
  deleteOrder,
  verifyOrder,
  ORDER_STATUS,
  ORDER_STATUS_TEXT,
  getOrderStatusText,
  formatOrder,
  formatOrderList,
  getSimUsage,
  getUserOrdersByUserId,
  getGlobalDiscount,
  checkUserHasOrders
} 