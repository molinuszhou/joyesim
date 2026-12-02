/**
 * iOS兼容性工具函数
 * 专门处理iOS设备上的动画和渲染问题
 */

// 检测是否为iOS设备
export const isIOS = () => {
  // #ifdef H5
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
  // #endif
  // #ifdef APP-PLUS
  return plus.os.name === 'iOS'
  // #endif
  return false
}

// 检测是否为Safari浏览器
export const isSafari = () => {
  // #ifdef H5
  return /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent)
  // #endif
  return false
}

// 检测是否为iOS Safari
export const isIOSSafari = () => {
  return isIOS() && isSafari()
}

// 获取iOS版本号
export const getIOSVersion = () => {
  // #ifdef H5
  const match = navigator.userAgent.match(/OS (\d+)_(\d+)_?(\d+)?/)
  if (match) {
    return parseInt(match[1])
  }
  // #endif
  // #ifdef APP-PLUS
  return parseInt(plus.os.version.split('.')[0])
  // #endif
  return 0
}

// 检测是否支持WebGL
export const isWebGLSupported = () => {
  try {
    // #ifdef H5
    if (typeof document !== 'undefined' && document.createElement) {
      const canvas = document.createElement('canvas')
      return !!(window.WebGLRenderingContext && 
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')))
    }
    // #endif
    return false
  } catch (e) {
    return false
  }
}

// 检测是否支持Canvas 2D
export const isCanvas2DSupported = () => {
  try {
    // #ifdef H5
    if (typeof document !== 'undefined' && document.createElement) {
      const canvas = document.createElement('canvas')
      return !!canvas.getContext('2d')
    }
    // #endif
    return false
  } catch (e) {
    return false
  }
}

// 获取最佳渲染器类型
export const getOptimalRenderer = () => {
  if (isIOSSafari()) {
    // iOS Safari使用SVG渲染器，性能更好
    return 'svg'
  } else if (isWebGLSupported()) {
    // 支持WebGL的设备使用Canvas渲染器
    return 'canvas'
  } else {
    // 降级到SVG
    return 'svg'
  }
}

// 优化动画性能的配置
export const getAnimationConfig = () => {
  const config = {
    renderer: getOptimalRenderer(),
    autoplay: true,
    loop: true,
    progressiveLoad: true, // 渐进式加载
    preserveAspectRatio: 'xMidYMid meet'
  }
  
  // iOS设备特殊配置
  if (isIOS()) {
    config.renderer = 'svg'
    config.progressiveLoad = false // iOS上禁用渐进式加载
  }
  
  return config
}

// 预加载动画文件
export const preloadAnimation = (url) => {
  return new Promise((resolve, reject) => {
    // #ifdef H5
    fetch(url)
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        return response.json()
      })
      .then(data => {
        resolve(data)
      })
      .catch(error => {
        console.error('预加载动画失败:', error)
        reject(error)
      })
    // #endif
    // #ifdef APP-PLUS
    // App端直接返回URL
    resolve(url)
    // #endif
  })
}

// 检测动画文件是否可访问
export const checkAnimationAccessibility = async (url) => {
  try {
    // #ifdef H5
    const response = await fetch(url, { method: 'HEAD' })
    return response.ok
    // #endif
    // #ifdef APP-PLUS
    return true // App端假设文件存在
    // #endif
  } catch (error) {
    console.error('检查动画文件可访问性失败:', error)
    return false
  }
}

// 创建动画容器的样式优化
export const getAnimationContainerStyle = () => {
  const style = {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  }
  
  // iOS设备特殊样式
  if (isIOS()) {
    style.transform = 'translateZ(0)' // 启用硬件加速
    style.webkitTransform = 'translateZ(0)'
    style.backfaceVisibility = 'hidden'
    style.webkitBackfaceVisibility = 'hidden'
  }
  
  return style
}

// 延迟执行函数，用于iOS设备
export const delayForIOS = (callback, delay = 100) => {
  if (isIOS()) {
    // iOS设备需要更长的延迟
    return setTimeout(callback, delay + 50)
  } else {
    return setTimeout(callback, delay)
  }
}

// 强制重绘元素
export const forceReflow = (element) => {
  if (element) {
    // #ifdef H5
    element.offsetHeight
    // #endif
  }
}

// 优化动画播放
export const optimizeAnimationPlayback = (lottieInstance) => {
  if (!lottieInstance) return
  
  // iOS设备特殊优化
  if (isIOS()) {
    // 设置较低的帧率以提高性能
    lottieInstance.setSpeed(0.8)
    
    // 启用硬件加速
    if (lottieInstance.container) {
      lottieInstance.container.style.transform = 'translateZ(0)'
      lottieInstance.container.style.webkitTransform = 'translateZ(0)'
    }
  }
}

// 清理动画资源
export const cleanupAnimation = (lottieInstance) => {
  if (lottieInstance && typeof lottieInstance.destroy === 'function') {
    try {
      lottieInstance.destroy()
    } catch (error) {
      console.error('清理动画资源失败:', error)
    }
  }
}

// 获取设备性能等级
export const getDevicePerformanceLevel = () => {
  // #ifdef H5
  const memory = navigator.deviceMemory || 4
  const cores = navigator.hardwareConcurrency || 4
  
  if (memory >= 8 && cores >= 8) {
    return 'high'
  } else if (memory >= 4 && cores >= 4) {
    return 'medium'
  } else {
    return 'low'
  }
  // #endif
  
  // #ifdef APP-PLUS
  // App端假设为中等性能
  return 'medium'
  // #endif
}

// 根据性能等级调整动画质量
export const getPerformanceOptimizedConfig = () => {
  const performanceLevel = getDevicePerformanceLevel()
  
  const config = {
    renderer: getOptimalRenderer(),
    autoplay: true,
    loop: true
  }
  
  switch (performanceLevel) {
    case 'low':
      config.renderer = 'svg' // 低性能设备使用SVG
      config.progressiveLoad = false
      break
    case 'medium':
      config.renderer = getOptimalRenderer()
      config.progressiveLoad = true
      break
    case 'high':
      config.renderer = 'canvas' // 高性能设备使用Canvas
      config.progressiveLoad = true
      break
  }
  
  return config
}

// 兼容性requestAnimationFrame实现
export const requestAnimationFrame = (callback) => {
  // #ifdef H5
  if (typeof window !== 'undefined') {
    return window.requestAnimationFrame || 
           window.webkitRequestAnimationFrame || 
           window.mozRequestAnimationFrame || 
           window.msRequestAnimationFrame ||
           ((cb) => setTimeout(cb, 16))(callback)
  }
  // #endif
  
  // #ifndef H5
  // 非H5环境使用setTimeout作为降级方案
  return setTimeout(callback, 16)
  // #endif
}

// 兼容性cancelAnimationFrame实现
export const cancelAnimationFrame = (id) => {
  // #ifdef H5
  if (typeof window !== 'undefined') {
    return window.cancelAnimationFrame || 
           window.webkitCancelAnimationFrame || 
           window.mozCancelAnimationFrame || 
           window.msCancelAnimationFrame ||
           clearTimeout(id)
  }
  // #endif
  
  // #ifndef H5
  // 非H5环境使用clearTimeout作为降级方案
  return clearTimeout(id)
  // #endif
} 