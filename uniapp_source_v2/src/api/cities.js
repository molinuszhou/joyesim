import { get, post } from './request.js'

/**
 * 城市相关API
 */
export const getCitiesByType = async (type) => {
  try {
    const response = await get(`/cities/type/${type}`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('获取城市信息失败:', error)
    throw error
  }
}

/**
 * 搜索城市
 * @param {string} keyword - 搜索关键字，长度1-100字符
 * @returns {Promise} 返回搜索结果
 */
export const searchCities = async (keyword) => {
  try {
    // 验证关键字长度
    if (!keyword || keyword.length < 1 || keyword.length > 100) {
      throw new Error('搜索关键字长度必须在1-100字符之间')
    }
    
    const response = await get(`/cities/search?keyword=${encodeURIComponent(keyword)}`)
    if(response.success){
      return response.data
    }
    return response
  } catch (error) {
    console.error('搜索城市失败:', error)
    throw error
  }
}

export const getPopularCities = async () => {
  return await getCitiesByType('popular')
}

export const getAllCities = async () => {
  return await getCitiesByType('all')
}

export const getRegionCities = async () => {
  return await getCitiesByType('region')
}