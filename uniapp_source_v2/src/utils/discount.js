import { getGlobalDiscount, checkUserHasOrders } from '@/api/order.js'
import { getUserInfo, checkLoginStatus } from '@/api/auth.js'

// 折扣缓存配置
const DISCOUNT_CACHE_KEY = 'global_discount_cache'
const DISCOUNT_CACHE_EXPIRY = 15 * 60 * 1000 // 15分钟过期时间（毫秒）

/**
 * 从缓存获取折扣信息
 * @returns {number|null} 折扣值，如果不存在或过期返回null
 */
export const getDiscountFromCache = () => {
  try {
    const cache = uni.getStorageSync(DISCOUNT_CACHE_KEY)
    if (!cache) return null
    
    const { discount, timestamp } = cache
    const now = Date.now()
    
    // 检查是否过期
    if (now - timestamp > DISCOUNT_CACHE_EXPIRY) {
      uni.removeStorageSync(DISCOUNT_CACHE_KEY)
      return null
    }
    
    return discount
  } catch (error) {
    console.error('获取折扣缓存失败:', error)
    return null
  }
}

/**
 * 保存折扣信息到缓存
 * @param {number} discount - 折扣值
 */
export const saveDiscountToCache = (discount) => {
  try {
    uni.setStorageSync(DISCOUNT_CACHE_KEY, {
      discount,
      timestamp: Date.now()
    })
  } catch (error) {
    console.error('保存折扣缓存失败:', error)
  }
}

/**
 * 获取全局折扣（优先从缓存获取）
 * @returns {Promise<number|null>} 折扣值，如果获取失败返回null
 */
export const fetchGlobalDiscount = async () => {
  try {
    // 优先从缓存获取
    const cachedDiscount = getDiscountFromCache()
    if (cachedDiscount !== null) {
      return cachedDiscount
    }
    
    // 缓存不存在或过期，请求接口
    const response = await getGlobalDiscount()
    console.log('getGlobalDiscount接口返回:', response)
    
    // 根据 order.js 中的实现，如果 success 为 true，返回的是 response.data
    // 所以 response 应该是 { discount: 0.1 } 格式
    let discount = null
    if (response) {
      // 优先检查 response.discount（这是 order.js 返回的格式）
      if (response.discount !== undefined && response.discount !== null) {
        discount = parseFloat(response.discount)
      } else if (response.data && response.data.discount !== undefined && response.data.discount !== null) {
        // 兼容其他可能的返回格式
        discount = parseFloat(response.data.discount)
      }
    }
    
    if (discount !== null && !isNaN(discount) && discount >= 0 && discount < 1) {
      console.log('成功获取折扣:', discount)
      saveDiscountToCache(discount)
      return discount
    }
    
    console.warn('获取全局折扣失败，返回格式异常或无效:', response, 'discount:', discount)
    
    return null
  } catch (error) {
    console.error('获取全局折扣失败:', error)
    return null
  }
}

/**
 * 检查用户是否有订单
 * @param {number} userId - 用户ID
 * @returns {Promise<boolean>} true表示用户有订单，false表示没有订单
 */
export const checkUserHasOrdersStatus = async (userId) => {
  try {
    const response = await checkUserHasOrders(userId)
    console.log('checkUserHasOrders接口返回:', response)
    if (response && response.success) {
      return response?.data?.hasOrders
    }
    return false
  } catch (error) {
    console.error('检查用户订单失败:', error)
    return false
  }
}

/**
 * 检查用户订单状态并返回是否为第一笔订单
 * @returns {Promise<{isFirstOrder: boolean, discount: number|null}>}
 */
export const checkUserOrderAndDiscount = async () => {
  const userInfo = getUserInfo()
  if (!userInfo || !userInfo.id) {
    return {
      isFirstOrder: false,
      discount: null
    }
  }
  
  try {
    // 检查用户是否有订单
    const hasOrders = await checkUserHasOrdersStatus(userInfo.id)
    const isFirstOrder = !hasOrders
    
    let discount = null
    // 如果是第一笔订单，获取全局折扣
    if (isFirstOrder) {
      discount = await fetchGlobalDiscount()
    }
    
    return {
      isFirstOrder,
      discount
    }
  } catch (error) {
    console.error('检查用户订单和折扣失败:', error)
    return {
      isFirstOrder: false,
      discount: null
    }
  }
}

/**
 * 初始化折扣信息（在组件加载时调用）
 * @returns {Promise<number|null>} 全局折扣值
 */
export const initGlobalDiscount = async () => {
  return await fetchGlobalDiscount()
}

/**
 * 处理购买前的折扣检查（在点击购买时调用）
 * @param {Function} onNotLoggedIn - 未登录时的回调函数
 * @returns {Promise<{isFirstOrder: boolean, discount: number|null, needLogin: boolean}>}
 */
export const handlePurchaseDiscountCheck = async (onNotLoggedIn) => {
  // 检查登录状态
  if (!checkLoginStatus()) {
    if (onNotLoggedIn) {
      onNotLoggedIn()
    }
    return {
      isFirstOrder: false,
      discount: null,
      needLogin: true
    }
  }
  
  // 已登录，检查订单和折扣
  const result = await checkUserOrderAndDiscount()
  return {
    ...result,
    needLogin: false
  }
}

/**
 * 计算折扣后的价格
 * @param {number} originalPrice - 原价
 * @param {number|null} discount - 折扣值（0-1之间的小数，如0.1表示10%折扣）
 * @returns {number} 折扣后的价格
 */
export const calculateDiscountedPrice = (originalPrice, discount) => {
  if (!discount || discount <= 0 || discount >= 1) {
    return originalPrice
  }
  return Math.round(originalPrice * discount * 100) / 100
}

