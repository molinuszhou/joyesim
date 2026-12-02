// eSIM业务相关API服务
import { get, post, put, del } from './request.js'

// 获取eSIM列表
export const getESIMList = async (params = {}) => {
  return await get('/esim/list', params)
}

// 获取eSIM详情
export const getESIMDetail = async (esimId) => {
  return await get(`/esim/${esimId}`)
}

// 购买eSIM
export const purchaseESIM = async (esimData) => {
  return await post('/esim/purchase', esimData)
}

// 激活eSIM
export const activateESIM = async (esimId, activationData) => {
  return await post(`/esim/${esimId}/activate`, activationData)
}

// 取消eSIM
export const cancelESIM = async (esimId) => {
  return await del(`/esim/${esimId}`)
}

// 更新eSIM信息
export const updateESIM = async (esimId, updateData) => {
  return await put(`/esim/${esimId}`, updateData)
}

// 获取eSIM安装指南
export const getESIMInstallGuide = async (esimId) => {
  return await get(`/esim/${esimId}/install-guide`)
}

// 获取eSIM使用状态
export const getESIMStatus = async (esimId) => {
  return await get(`/esim/${esimId}/status`)
}

// 获取可用地区列表
export const getRegions = async () => {
  return await get('/esim/regions')
}

// 获取热门eSIM套餐
export const getPopularESIM = async () => {
  return await get('/esim/popular')
}

// 搜索eSIM套餐
export const searchESIM = async (keyword, filters = {}) => {
  return await get('/esim/search', {
    keyword,
    ...filters
  })
}

// 获取eSIM套餐详情
export const getESIMPackage = async (packageId) => {
  return await get(`/esim/package/${packageId}`)
}

// 获取用户eSIM历史
export const getESIMHistory = async (params = {}) => {
  return await get('/esim/history', params)
}

// 续费eSIM
export const renewESIM = async (esimId, renewalData) => {
  return await post(`/esim/${esimId}/renew`, renewalData)
}

// 获取eSIM使用统计
export const getESIMUsage = async (esimId, period = 'month') => {
  return await get(`/esim/${esimId}/usage`, { period })
}

// 获取eSIM技术支持
export const getESIMSupport = async (esimId) => {
  return await get(`/esim/${esimId}/support`)
}

// 根据ICCID获取安装说明
export const getSimInstructionsByIccid = async (iccid) => {
  return await get(`/airalo/sim/${iccid}/instructions`)
}

// 新增：获取兼容设备（精简版）
export const getCompatibleDevicesLite = async () => {
  return await get('/airalo/compatible-devices-lite')
}
