/**
 * 页面跳转工具函数
 * 自动根据页面类型选择合适的跳转方式
 */

// tabBar 页面列表
const TAB_BAR_PAGES = [
  '/pages/index/index',
  '/pages/myesim/myesim', 
  '/pages/profile/profile'
]

/**
 * 智能页面跳转
 * @param {string} url - 目标页面路径
 * @param {Object} options - 跳转选项
 */
export const smartNavigate = (url, options = {}) => {
  const { type = 'auto', ...restOptions } = options
  
  // 如果指定了跳转类型，直接使用
  if (type !== 'auto') {
    switch (type) {
      case 'navigateTo':
        return uni.navigateTo({ url, ...restOptions })
      case 'redirectTo':
        return uni.redirectTo({ url, ...restOptions })
      case 'reLaunch':
        return uni.reLaunch({ url, ...restOptions })
      case 'switchTab':
        return uni.switchTab({ url, ...restOptions })
      default:
        console.warn('未知的跳转类型:', type)
        return uni.navigateTo({ url, ...restOptions })
    }
  }
  
  // 自动判断跳转方式
  if (TAB_BAR_PAGES.includes(url)) {
    // tabBar 页面使用 switchTab
    console.log('使用 switchTab 跳转到 tabBar 页面:', url)
    return uni.switchTab({ url, ...restOptions })
  } else {
    // 普通页面使用 navigateTo
    console.log('使用 navigateTo 跳转到普通页面:', url)
    return uni.navigateTo({ url, ...restOptions })
  }
}

/**
 * 检查页面是否为 tabBar 页面
 * @param {string} url - 页面路径
 * @returns {boolean} - 是否为 tabBar 页面
 */
export const isTabBarPage = (url) => {
  return TAB_BAR_PAGES.includes(url)
}

/**
 * 获取合适的跳转方式
 * @param {string} url - 页面路径
 * @returns {string} - 跳转方式
 */
export const getNavigationType = (url) => {
  return isTabBarPage(url) ? 'switchTab' : 'navigateTo'
}

/**
 * 带重定向的登录跳转
 * @param {string} redirectUrl - 重定向页面路径
 */
export const navigateToLoginWithRedirect = (redirectUrl) => {
  const encodedRedirect = encodeURIComponent(redirectUrl)
  uni.navigateTo({
    url: `/pages/login/login?redirect=${encodedRedirect}`
  })
}

/**
 * 登录成功后的智能跳转
 * @param {string} redirectUrl - 重定向页面路径（可选）
 */
export const navigateAfterLogin = (redirectUrl = null) => {
  if (redirectUrl) {
    // 有重定向页面，根据页面类型选择跳转方式
    if (isTabBarPage(redirectUrl)) {
      uni.switchTab({ url: redirectUrl })
    } else {
      uni.navigateTo({ url: redirectUrl })
    }
  } else {
    // 没有重定向，跳转到首页
    uni.switchTab({ url: '/pages/index/index' })
  }
} 