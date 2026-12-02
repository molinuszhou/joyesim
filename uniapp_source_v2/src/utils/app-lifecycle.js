/**
 * 应用生命周期管理工具
 * 统一处理应用前后台切换、登录状态检查等
 */

import { checkLoginStatus, validateToken } from '@/api/auth.js'

// 应用后台时间阈值（毫秒）
const BACKGROUND_THRESHOLD = 5 * 60 * 1000 // 5分钟

// 应用生命周期状态
let appState = {
  isInBackground: false,
  lastBackgroundTime: null,
  backgroundTimer: null
}

/**
 * 初始化应用生命周期管理
 */
export const initAppLifecycle = () => {
  console.log('初始化应用生命周期管理')
  
  // 监听应用进入后台
  uni.onAppHide(() => {
    console.log('应用进入后台')
    handleAppBackground()
  })
  
  // 监听应用恢复前台
  uni.onAppShow(() => {
    console.log('应用恢复前台')
    handleAppForeground()
  })
  
  // 注意：onPageShow 是页面生命周期钩子，不是全局 API
  // 需要在具体页面组件中使用，这里移除
}

/**
 * 处理应用进入后台
 */
const handleAppBackground = () => {
  try {
    appState.isInBackground = true
    appState.lastBackgroundTime = Date.now()
    
    // 记录后台时间到本地存储
    uni.setStorageSync('app_last_background_time', appState.lastBackgroundTime)
    
    console.log('记录应用进入后台时间:', new Date(appState.lastBackgroundTime).toLocaleString())
  } catch (error) {
    console.error('处理应用进入后台失败:', error)
  }
}

/**
 * 处理应用恢复前台
 */
const handleAppForeground = () => {
  try {
    appState.isInBackground = false
    
    // 检查是否需要在后台停留时间过长
    if (appState.lastBackgroundTime) {
      const backgroundDuration = Date.now() - appState.lastBackgroundTime
      
      if (backgroundDuration > BACKGROUND_THRESHOLD) {
        console.log(`应用在后台停留${Math.round(backgroundDuration / 1000)}秒，需要重新验证状态`)
        
        // 发送应用恢复事件
        uni.$emit('appResumed')
        
        // 清除后台时间记录
        uni.removeStorageSync('app_last_background_time')
        appState.lastBackgroundTime = null
      }
    }
    
    console.log('应用恢复前台')
  } catch (error) {
    console.error('处理应用恢复前台失败:', error)
  }
}

/**
 * 检查应用是否需要重新验证登录状态
 * @returns {boolean} 是否需要重新验证
 */
export const shouldRevalidateLogin = () => {
  try {
    const lastBackgroundTime = uni.getStorageSync('app_last_background_time')
    if (!lastBackgroundTime) {
      return false
    }
    
    const backgroundDuration = Date.now() - lastBackgroundTime
    return backgroundDuration > BACKGROUND_THRESHOLD
  } catch (error) {
    console.error('检查是否需要重新验证登录状态失败:', error)
    return false
  }
}

/**
 * 强制重新验证登录状态
 * @returns {Promise<boolean>} 验证结果
 */
export const forceRevalidateLogin = async () => {
  try {
    console.log('强制重新验证登录状态')
    
    // 清除后台时间记录
    uni.removeStorageSync('app_last_background_time')
    appState.lastBackgroundTime = null
    
    // 验证Token有效性
    const isValid = await validateToken()
    
    if (!isValid) {
      console.log('Token验证失败，清除登录状态')
      // 这里可以调用logout函数清除本地数据
      return false
    }
    
    console.log('Token验证成功')
    return true
  } catch (error) {
    console.error('强制重新验证登录状态失败:', error)
    return false
  }
}

/**
 * 获取应用生命周期状态
 * @returns {Object} 应用状态信息
 */
export const getAppState = () => {
  return { ...appState }
}

/**
 * 清理应用生命周期管理
 */
export const cleanupAppLifecycle = () => {
  try {
    // 清理定时器
    if (appState.backgroundTimer) {
      clearTimeout(appState.backgroundTimer)
      appState.backgroundTimer = null
    }
    
    // 重置状态
    appState = {
      isInBackground: false,
      lastBackgroundTime: null,
      backgroundTimer: null
    }
    
    console.log('清理应用生命周期管理')
  } catch (error) {
    console.error('清理应用生命周期管理失败:', error)
  }
} 