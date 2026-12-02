import { get } from './request.js'

/**
 * 根据查询关键字获取运营商列表
 * @param {string} query - 查询关键字（城市slug或world）
 * @returns {Promise<Object>} - 响应数据
 */
export const queryOperators = async (query) => {
  try {
    const response = await get(`/operators/query/${query}`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('查询运营商失败:', error)
    return {
      success: false,
      message: '查询运营商失败',
      data: []
    }
  }
}

/**
 * 根据套餐ID获取套餐详情
 * @param {string} packageId - 套餐ID
 * @returns {Promise<Object>} - 响应数据
 */
export const getPackageDetail = async (packageId) => {
  try {
    const response = await get(`/operators/package/${packageId}`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取套餐详情失败:', error)
    return {
      success: false,
      message: '获取套餐详情失败',
      data: null
    }
  }
}

/**
 * 根据运营商ID和套餐类型获取套餐列表
 * @param {number} operatorId - 运营商数据库ID
 * @param {string} packageType - 套餐类型
 * @returns {Promise<Object>} - 响应数据
 */
export const getOperatorPackages = async (operatorId, packageType = 'sim') => {
  try {
    const response = await get(`/operators/operator/${operatorId}/packages/${packageType}`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取运营商套餐列表失败:', error)
    return {
      success: false,
      message: '获取运营商套餐列表失败',
      data: []
    }
  }
}

export const getOperatorESIM = async (packageId) => {
  try {
    // /operator/:packageId
    const response = await get(`/operators/operator/${packageId}`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取运营商套餐详情失败:', error)
    return {
      success: false,
      message: '获取运营商套餐详情失败',
      data: null
    }
  }
}

export default {
  queryOperators,
  getPackageDetail,
  getOperatorPackages,
  getOperatorESIM
} 