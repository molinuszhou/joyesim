/**
 * 用户行为分析工具类
 * 用于追踪用户行为、页面访问、应用生命周期等
 */

import { checkLoginStatus, getUserInfo } from '@/api/auth.js'
import { post } from '@/api/request.js'

const UUID_KEY = 'analytics_uuid'
const SESSION_KEY = 'analytics_session'
const PAGE_STACK_KEY = 'analytics_page_stack'
const EVENT_CACHE_KEY = 'analytics_event_cache'

const appState = {
  isInBackground: false,
  lastBackgroundTime: null,
  currentSession: null,
  pageStack: [],
  pageTimers: {},
  eventQueue: [],
  isReporting: false,
  reportTimer: null,
  processedPages: new Set(),
  lastBackgroundTimestamp: 0
}

const REPORT_CONFIG = {
  batchSize: 10,
  batchInterval: 30000,
  maxCacheSize: 100,
  retryTimes: 3,
  retryDelay: 5000
}

/**
 * 生成UUID
 * @returns {string} UUID字符串
 */
function generateUUID() {
  try {
    // #ifdef APP-PLUS
    if (plus && plus.device) {
      return plus.device.uuid || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    }
    // #endif
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}-${Math.random().toString(36).substr(2, 9)}`
  } catch (error) {
    console.error('生成UUID失败:', error)
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }
}

/**
 * 获取或创建用户唯一标识
 * @returns {string} 用户唯一标识（UUID或用户ID）
 */
function getUserIdentifier() {
  try {
    if (checkLoginStatus()) {
      const userInfo = getUserInfo()
      if (userInfo && userInfo.id) {
        return String(userInfo.id)
      }
    }
    let uuid = uni.getStorageSync(UUID_KEY)
    if (!uuid) {
      uuid = generateUUID()
      uni.setStorageSync(UUID_KEY, uuid)
    }
    return uuid
  } catch (error) {
    console.error('获取用户标识失败:', error)
    return `temp-${Date.now()}`
  }
}

/**
 * 获取或创建会话ID
 * @returns {string} 会话ID
 */
function getSessionId() {
  try {
    let sessionId = uni.getStorageSync(SESSION_KEY)
    if (!sessionId) {
      sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      uni.setStorageSync(SESSION_KEY, sessionId)
    }
    return sessionId
  } catch (error) {
    console.error('获取会话ID失败:', error)
    return `session-${Date.now()}`
  }
}

/**
 * 创建新会话
 * @returns {string} 新会话ID
 */
function createNewSession() {
  const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  uni.setStorageSync(SESSION_KEY, sessionId)
  appState.currentSession = sessionId
  return sessionId
}

/**
 * 获取当前页面路径
 * @returns {string} 页面路径
 */
function getCurrentPagePath() {
  try {
    // #ifdef APP-PLUS || H5 || MP
    const pages = getCurrentPages()
    if (pages && pages.length > 0) {
      const currentPage = pages[pages.length - 1]
      if (currentPage && currentPage.route) {
        return '/' + currentPage.route
      }
    }
    // #endif
    return '/'
  } catch (error) {
    console.error('获取当前页面路径失败:', error)
    return '/'
  }
}

/**
 * 获取页面标题
 * @param {string} pagePath - 页面路径
 * @returns {string} 页面标题
 */
function getPageTitle(pagePath) {
  const pageTitleMap = {
    '/pages/index/index': 'Shop',
    '/pages/myesim/myesim': 'My eSIM',
    '/pages/profile/profile': 'Profile',
    '/pages/login/login': 'Login',
    '/pages/login/register': 'Register'
  }
  return pageTitleMap[pagePath] || pagePath
}

/**
 * 初始化用户行为分析
 */
export function initAnalytics() {
  appState.currentSession = getSessionId()
  appState.pageStack = []
  appState.processedPages.clear()
  appState.pageTimers = {}
  try {
    uni.removeStorageSync(PAGE_STACK_KEY)
  } catch (error) {
    console.error('清空页面栈失败:', error)
  }
  trackAppEvent('app_launch', {
    timestamp: Date.now()
  })
  try {
    const cachedEvents = uni.getStorageSync(EVENT_CACHE_KEY)
    if (Array.isArray(cachedEvents) && cachedEvents.length > 0) {
      appState.eventQueue = cachedEvents
    }
  } catch (error) {
    console.error('恢复事件队列失败:', error)
  }
  uni.onAppHide(() => {
    handleAppBackground()
  })
  uni.onAppShow(() => {
    handleAppForeground()
  })
  startBatchReportTimer()
  if (appState.eventQueue.length > 0) {
    reportEvents()
  }
}

/**
 * 处理应用进入后台
 */
function handleAppBackground() {
  try {
    const currentTime = Date.now()
    if (currentTime - appState.lastBackgroundTimestamp < 1000) {
      return
    }
    appState.isInBackground = true
    appState.lastBackgroundTime = currentTime
    appState.lastBackgroundTimestamp = currentTime
    const currentPage = getCurrentPagePath()
    if (appState.pageTimers[currentPage]) {
      const pageTimer = appState.pageTimers[currentPage]
      if (pageTimer.timer) {
        clearInterval(pageTimer.timer)
        pageTimer.timer = null
      }
    }
    trackAppEvent('app_background', {
      page_path: currentPage,
      timestamp: appState.lastBackgroundTime
    })
    reportEvents()
  } catch (error) {
    console.error('处理应用进入后台失败:', error)
  }
}

/**
 * 处理应用恢复前台
 */
function handleAppForeground() {
  try {
    const currentTime = Date.now()
    const backgroundDuration = appState.lastBackgroundTime
      ? currentTime - appState.lastBackgroundTime
      : 0
    appState.isInBackground = false
    if (backgroundDuration > 5 * 60 * 1000) {
      createNewSession()
      appState.pageStack = []
      appState.processedPages.clear()
      uni.removeStorageSync(PAGE_STACK_KEY)
    }
    const currentPage = getCurrentPagePath()
    if (currentPage && currentPage !== '/') {
      const hasCurrentPageInStack = appState.pageStack.some(page => page.page_path === currentPage)
      if (!hasCurrentPageInStack && appState.pageStack.length > 0) {
        appState.pageStack = []
        appState.processedPages.clear()
      }
      if (appState.pageTimers[currentPage]) {
        appState.pageTimers[currentPage].startTime = currentTime
      } else {
        startPageTimer(currentPage)
      }
    }
    trackAppEvent('app_foreground', {
      page_path: currentPage,
      background_duration: backgroundDuration,
      timestamp: currentTime
    })
    appState.lastBackgroundTime = null
  } catch (error) {
    console.error('处理应用恢复前台失败:', error)
  }
}

/**
 * 追踪页面访问
 * @param {string} pagePath - 页面路径（可选，不传则自动获取）
 * @param {Object} extraData - 额外数据
 */
export function trackPageView(pagePath = null, extraData = {}) {
  try {
    const path = pagePath || getCurrentPagePath()
    const pageTitle = getPageTitle(path)
    const timestamp = Date.now()
    let previousPage = null
    if (appState.pageStack.length > 0) {
      const lastPage = appState.pageStack[appState.pageStack.length - 1]
      if (lastPage.page_path !== path) {
        previousPage = lastPage.page_path
      } else {
        previousPage = null
      }
    }
    if (appState.pageStack.length > 0) {
      const lastPage = appState.pageStack[appState.pageStack.length - 1]
      if (lastPage.page_path !== path) {
        if (appState.pageTimers[lastPage.page_path]) {
          const pageTimer = appState.pageTimers[lastPage.page_path]
          if (pageTimer.timer) {
            clearInterval(pageTimer.timer)
          }
          delete appState.pageTimers[lastPage.page_path]
        }
        appState.pageStack.pop()
        appState.processedPages.delete(lastPage.page_path)
      }
    }
    const pageViewData = {
      page_path: path,
      page_title: pageTitle,
      previous_page: previousPage,
      timestamp: timestamp,
      ...extraData
    }
    if (appState.pageStack.length > 0 && appState.pageStack[appState.pageStack.length - 1].page_path === path) {
      appState.pageStack[appState.pageStack.length - 1].enter_time = timestamp
      appState.processedPages.delete(path)
    } else {
      appState.pageStack.push({
        page_path: path,
        page_title: pageTitle,
        enter_time: timestamp
      })
      appState.processedPages.delete(path)
    }
    if (appState.pageStack.length > 50) {
      appState.pageStack.shift()
    }
    try {
      uni.setStorageSync(PAGE_STACK_KEY, appState.pageStack)
    } catch (error) {
      console.error('保存页面栈失败:', error)
    }
    const event = createEvent('page_view', pageViewData)
    addEventToQueue(event)
    startPageTimer(path)
  } catch (error) {
    console.error('追踪页面访问失败:', error)
  }
}

/**
 * 追踪页面离开
 * @param {string} pagePath - 页面路径（可选，不传则从页面栈获取）
 */
export function trackPageHide(pagePath = null) {
  try {
    const timestamp = Date.now()
    let path = pagePath
    if (!path && appState.pageStack.length > 0) {
      const lastPage = appState.pageStack[appState.pageStack.length - 1]
      path = lastPage.page_path
    }
    if (!path) {
      path = getCurrentPagePath()
    }
    if (!path || path === '/') {
      return
    }
    if (appState.processedPages.has(path)) {
      return
    }
    let duration = 0
    let pageTitle = getPageTitle(path)
    if (appState.pageStack.length > 0) {
      const lastPage = appState.pageStack[appState.pageStack.length - 1]
      if (lastPage.page_path === path) {
        pageTitle = lastPage.page_title || pageTitle
        if (lastPage.enter_time) {
          duration = timestamp - lastPage.enter_time
        }
      } else {
        let found = false
        for (let i = appState.pageStack.length - 1; i >= 0; i--) {
          if (appState.pageStack[i].page_path === path) {
            pageTitle = appState.pageStack[i].page_title || pageTitle
            if (appState.pageStack[i].enter_time) {
              duration = timestamp - appState.pageStack[i].enter_time
            }
            found = true
            break
          }
        }
      }
    }
    if (duration === 0 && appState.pageTimers[path]) {
      const pageTimer = appState.pageTimers[path]
      duration = timestamp - pageTimer.startTime
    }
    if (appState.pageTimers[path]) {
      const pageTimer = appState.pageTimers[path]
      if (pageTimer.timer) {
        clearInterval(pageTimer.timer)
      }
      delete appState.pageTimers[path]
    }
    appState.processedPages.add(path)
    const event = createEvent('page_hide', {
      page_path: path,
      page_title: pageTitle,
      duration: duration,
      timestamp: timestamp
    })
    addEventToQueue(event)
  } catch (error) {
    console.error('追踪页面离开失败:', error)
  }
}

/**
 * 启动页面计时器
 * @param {string} pagePath - 页面路径
 */
function startPageTimer(pagePath) {
  try {
    if (appState.pageTimers[pagePath]) {
      const pageTimer = appState.pageTimers[pagePath]
      if (pageTimer.timer) {
        clearInterval(pageTimer.timer)
      }
    }
    appState.pageTimers[pagePath] = {
      startTime: Date.now(),
      timer: null
    }
  } catch (error) {
    console.error('启动页面计时器失败:', error)
  }
}

/**
 * 追踪页面停留时间（中间上报）
 * @param {string} pagePath - 页面路径
 * @param {number} duration - 停留时长（毫秒）
 * @param {boolean} isIntermediate - 是否为中间上报
 */
function trackPageDuration(pagePath, duration, isIntermediate = false) {
  try {
    const event = createEvent('page_duration', {
      page_path: pagePath,
      page_title: getPageTitle(pagePath),
      duration: duration,
      is_intermediate: isIntermediate,
      timestamp: Date.now()
    })
    addEventToQueue(event)
  } catch (error) {
    console.error('追踪页面停留时间失败:', error)
  }
}

/**
 * 追踪用户操作
 * @param {string} actionName - 操作名称
 * @param {Object} actionData - 操作数据
 */
export function trackUserAction(actionName, actionData = {}) {
  try {
    const currentPage = getCurrentPagePath()
    const event = createEvent('user_action', {
      action_name: actionName,
      page_path: currentPage,
      page_title: getPageTitle(currentPage),
      ...actionData,
      timestamp: Date.now()
    })
    addEventToQueue(event)
  } catch (error) {
    console.error('追踪用户操作失败:', error)
  }
}

/**
 * 追踪应用事件
 * @param {string} eventType - 事件类型
 * @param {Object} eventData - 事件数据
 */
function trackAppEvent(eventType, eventData = {}) {
  try {
    const event = createEvent('app_event', {
      event_type: eventType,
      ...eventData,
      timestamp: Date.now()
    })
    addEventToQueue(event)
  } catch (error) {
    console.error('追踪应用事件失败:', error)
  }
}

/**
 * 创建事件对象
 * @param {string} eventType - 事件类型
 * @param {Object} eventData - 事件数据
 * @returns {Object} 事件对象
 */
function createEvent(eventType, eventData) {
  return {
    event_type: eventType,
    user_id: getUserIdentifier(),
    session_id: appState.currentSession || getSessionId(),
    device_info: getDeviceInfo(),
    app_info: getAppInfo(),
    ...eventData
  }
}

/**
 * 获取设备信息
 * @returns {Object} 设备信息
 */
function getDeviceInfo() {
  try {
    const systemInfo = uni.getSystemInfoSync()
    return {
      platform: systemInfo.platform,
      system: systemInfo.system,
      version: systemInfo.version,
      model: systemInfo.model,
      brand: systemInfo.brand
    }
  } catch (error) {
    console.error('获取设备信息失败:', error)
    return {}
  }
}

/**
 * 获取应用信息
 * @returns {Object} 应用信息
 */
function getAppInfo() {
  try {
    // #ifdef APP-PLUS
    return {
      app_version: plus.runtime.version,
      app_name: plus.runtime.appid
    }
    // #endif
    // #ifndef APP-PLUS
    return {
      app_version: '1.0.0',
      app_name: 'esim-app'
    }
    // #endif
  } catch (error) {
    console.error('获取应用信息失败:', error)
    return {
      app_version: '1.0.0',
      app_name: 'esim-app'
    }
  }
}

/**
 * 添加事件到队列
 * @param {Object} event - 事件对象
 */
function addEventToQueue(event) {
  try {
    appState.eventQueue.push(event)
    if (appState.eventQueue.length > REPORT_CONFIG.maxCacheSize) {
      appState.eventQueue.shift()
    }
    try {
      uni.setStorageSync(EVENT_CACHE_KEY, appState.eventQueue)
    } catch (error) {
      console.error('保存事件队列失败:', error)
    }
    if (appState.eventQueue.length >= REPORT_CONFIG.batchSize) {
      reportEvents()
    }
  } catch (error) {
    console.error('添加事件到队列失败:', error)
  }
}

/**
 * 启动批量上报定时器
 */
function startBatchReportTimer() {
  try {
    if (appState.reportTimer) {
      clearInterval(appState.reportTimer)
    }
    appState.reportTimer = setInterval(() => {
      if (appState.eventQueue.length > 0 && !appState.isInBackground) {
        reportEvents()
      }
    }, REPORT_CONFIG.batchInterval)
  } catch (error) {
    console.error('启动批量上报定时器失败:', error)
  }
}

/**
 * 上报事件
 */
async function reportEvents() {
  if (appState.isReporting || appState.eventQueue.length === 0) {
    return
  }
  appState.isReporting = true
  try {
    const eventsToReport = appState.eventQueue.splice(0, REPORT_CONFIG.batchSize)
    const reportData = {
      events: eventsToReport,
      user_id: getUserIdentifier(),
      session_id: appState.currentSession || getSessionId(),
      timestamp: Date.now()
    }
    const response = await post('/analytics/events', reportData)
    if (response && response.success !== false) {
      updateEventCache()
    } else {
      appState.eventQueue.unshift(...eventsToReport)
      console.error('事件上报失败，已重新加入队列')
    }
  } catch (error) {
    console.error('上报事件异常:', error)
  } finally {
    appState.isReporting = false
  }
}

/**
 * 更新事件缓存
 */
function updateEventCache() {
  try {
    if (appState.eventQueue.length > 0) {
      uni.setStorageSync(EVENT_CACHE_KEY, appState.eventQueue)
    } else {
      uni.removeStorageSync(EVENT_CACHE_KEY)
    }
  } catch (error) {
    console.error('更新事件缓存失败:', error)
  }
}

/**
 * 获取用户路径
 * @returns {Array} 用户路径数组
 */
export function getUserJourney() {
  return [...appState.pageStack]
}

/**
 * 清理分析工具
 */
export function cleanupAnalytics() {
  try {
    const currentPage = getCurrentPagePath()
    trackAppEvent('app_close', {
      page_path: currentPage,
      timestamp: Date.now()
    })
    if (appState.reportTimer) {
      clearInterval(appState.reportTimer)
      appState.reportTimer = null
    }
    Object.keys(appState.pageTimers).forEach(pagePath => {
      const pageTimer = appState.pageTimers[pagePath]
      if (pageTimer.timer) {
        clearInterval(pageTimer.timer)
      }
    })
    appState.pageTimers = {}
    if (appState.eventQueue.length > 0) {
      reportEvents()
    }
  } catch (error) {
    console.error('清理用户行为分析工具失败:', error)
  }
}
