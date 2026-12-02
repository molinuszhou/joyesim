<script>
import { initAppLifecycle, cleanupAppLifecycle } from '@/utils/app-lifecycle.js'
import { initAnalytics, cleanupAnalytics } from '@/utils/analytics.js'
import { getLocale, t, initLocale } from '@/utils/i18n.js'
// #ifdef APP-PLUS
import * as metaSdk from '@/uni_modules/tt-meta-sdk'
// #endif

export default {
  onLaunch: function () {
    console.log('App Launch')
    
    // 初始化应用生命周期管理
    initAppLifecycle()
    // 初始化用户行为分析
    initAnalytics()
    // 初始化AppsFlyer（需要在app-plus平台）
    // #ifdef APP-PLUS
    this.initAppsFlyer()
    // #endif
    
    // 初始化 Meta(Facebook) SDK 实例
    // #ifdef APP-PLUS
    const metaSDKInstance = metaSdk.getTTMetaSDK()
    this.checkMetaSDKInitialization(metaSDKInstance)
    // #endif

    // 初始化语言设置（读取iOS系统语言）
    this.initLanguage()
    
    // 设置tabBar国际化文本
    this.setTabBarI18n()
    
    // 监听语言切换事件，更新tabBar文本
    this.setupLanguageChangeListener()
    
    // 全局监听登录状态变化
    uni.$on('loginStatusChanged', () => {
      console.log('App收到登录状态变化事件')
      // 可以在这里添加全局的登录状态处理逻辑
    })
  },
  onShow: function () {
    console.log('App Show')
    // 应用显示时重新设置tabBar文本，确保显示正确
    setTimeout(() => {
      this.updateTabBarText()
    }, 200)
  },
  onHide: function () {
    console.log('App Hide')
  },
  onUnload: function () {
    // 清理全局事件监听器
    uni.$off('loginStatusChanged')
    uni.$off('localeChanged')
    
    // 清理应用生命周期管理
    cleanupAppLifecycle()
    // 清理用户行为分析
    cleanupAnalytics()
  },
  
  methods: {
    checkMetaSDKInitialization(metaSDKInstance) {
      try {
        // 1. 检查对象是否存在
        if (!metaSDKInstance) {
          console.error('Meta SDK 实例为 null 或 undefined')
        }
        const availableMethods = []
        // 检查已知的标准方法
        const standardMethods = ['login', 'logout', 'share']
        standardMethods.forEach(method => {
          if (typeof metaSDKInstance[method] === 'function') {
            availableMethods.push(method)
          }
        })
        console.log('✅ Meta SDK 初始化验证通过')
        console.log('  - 可用方法:', availableMethods.length > 0 ? availableMethods : ['login', 'logout'])
      } catch (error) {
        console.error('验证 Meta SDK 初始化时出错:', error)
      }
    },
    // 初始化AppsFlyer
    initAppsFlyer() {
      try {
        const appsFlyer = uni.requireNativePlugin('sn-appsflyer')
        
        // 监听newintent事件（用于处理应用打开参数）
        plus.globalEvent.addEventListener('newintent', (e) => {
          var args = plus.runtime.arguments
          if (args) {
            // 处理args参数，如直达到某新页面等
            console.log('onLaunch-newintent', args)
          }
        })
        
        // 注册AppOpenAttribution，如果无法获取，请使用 plus.runtime.arguments或newintent事件
        appsFlyer.onAppOpenAttribution({}, (e) => {})
        
        appsFlyer.initSdk(
          {
            devKey: 'e2MsC4Yx8wp8wreDuTAtoa', // TODO: 替换为你的AppsFlyer Dev Key
            isDebug: false, // 开发环境可设置为true，生产环境建议false
            // 以下2个参数是iOS特有（android平台传参也无所谓，不会读取）
            appId: '6749521733', // TODO: 替换为苹果App Store App ID
            timeToWaitForATTUserAuthorization: 100, // for iOS 14.5
          },
          (e) => {
            // e.code = 0 表示成功
            // e.msg
            if (e.code == 0) {
              if (!e.data) {
                console.log('initSdk success')
              } else {
                // console.log('参数=========',e.data.data.deep_link_sub1)
                if (e.data && e.data.type == 'onInstallConversionDataLoaded') {
                  console.log('onInstallConversionDataLoaded', e.data.data)
                }
              }
            } else {
              console.log('initSdk fail', e)
            }
          }
        )
        
        console.log('AppsFlyer 初始化代码已执行')
      } catch (error) {
        console.error('AppsFlyer 初始化异常:', error)
      }
    },   
    // 初始化语言设置
    async initLanguage() {
      try {
        console.log('开始初始化语言设置...')
        // 异步初始化语言设置（读取iOS系统语言）
        await initLocale()
        console.log('语言设置初始化完成，当前语言:', getLocale())
        
        // 语言初始化完成后立即更新tabBar文本
        setTimeout(() => {
          this.updateTabBarText()
        }, 200)
        
        // 触发语言初始化完成事件，通知其他组件
        uni.$emit('languageInitialized', getLocale())
      } catch (error) {
        console.error('初始化语言设置失败:', error)
        // 即使失败也要触发事件，避免其他组件一直等待
        uni.$emit('languageInitialized', 'en')
      }
    },
    
    // 设置tabBar国际化文本
    setTabBarI18n() {
      try {
        // 获取当前语言
        const currentLocale = getLocale()
        console.log('设置tabBar国际化，当前语言:', currentLocale)
        
        // 延迟设置，确保tabBar完全初始化
        setTimeout(() => {
          this.updateTabBarText()
        }, 100)
      } catch (error) {
        console.error('设置tabBar国际化失败:', error)
      }
    },
    
    // 设置语言切换监听器
    setupLanguageChangeListener() {
      // 先移除旧的监听器，避免重复监听
      uni.$off('localeChanged')
      
      // 设置新的监听器
      uni.$on('localeChanged', (locale) => {
        console.log('App收到语言切换事件:', locale)
        console.log('准备更新tabBar文本...')
        // 延迟更新，确保语言切换完成
        setTimeout(() => {
          this.updateTabBarText()
        }, 100)
      })
    },
    
    // 更新tabBar文本
    updateTabBarText() {
      try {
        // 获取当前语言
        const currentLocale = getLocale()
        console.log('更新tabBar文本，当前语言:', currentLocale)
        
        // 设置tabBar文本
        uni.setTabBarItem({
          index: 0,
          text: t('nav.shop'),
          success: () => {
            console.log('商店tabBar文本设置成功:', t('nav.shop'))
          },
          fail: (err) => {
            console.error('商店tabBar文本设置失败:', err)
          }
        })
        
        uni.setTabBarItem({
          index: 1,
          text: t('nav.myEsim'),
          success: () => {
            console.log('我的eSIM tabBar文本设置成功:', t('nav.myEsim'))
          },
          fail: (err) => {
            console.error('我的eSIM tabBar文本设置失败:', err)
          }
        })
        
        uni.setTabBarItem({
          index: 2,
          text: t('nav.profile'),
          success: () => {
            console.log('个人资料tabBar文本设置成功:', t('nav.profile'))
          },
          fail: (err) => {
            console.error('个人资料tabBar文本设置失败:', err)
          }
        })
        
        console.log('tabBar国际化设置完成')
      } catch (error) {
        console.error('更新tabBar文本失败:', error)
        // 如果失败，延迟重试
        setTimeout(() => {
          this.updateTabBarText()
        }, 500)
      }
    }
  }
  
  // onPageLoad: function (options) {
  //   // 获取当前页面路径
  //   const pages = getCurrentPages()
  //   if (pages.length > 0) {
  //     const currentPage = pages[pages.length - 1]
  //     const currentPath = '/' + currentPage.route
  //     console.log(currentPath)
  //   }
  // }
}
</script>

<style>
/*每个页面公共css */

/* 全局 Toast 层级设置 */
uni-toast {
  z-index: 10000 !important;
}

/* Native tabBar is fixed in the Android WebView. Reserve its visual height for every
   tab page so lists can scroll fully above it. */
:root {
  --joyesim-tabbar-height: 60px;
}

page,
uni-page,
uni-page-wrapper,
uni-page-body {
  box-sizing: border-box;
}

uni-page-body {
  padding-bottom: calc(var(--joyesim-tabbar-height) + env(safe-area-inset-bottom, 0px)) !important;
}

/* 原生tabBar样式，与自定义BottomNav.vue保持一致 */
.uni-tabbar {
  background: white !important;
  border-top: 1rpx solid #f0f0f0 !important;
  box-shadow: 0 -2rpx 8rpx rgba(0, 0, 0, 0.1) !important;
  min-height: var(--joyesim-tabbar-height) !important;
  padding-bottom: env(safe-area-inset-bottom, 0px) !important;
}

.uni-tabbar__item {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  gap: 4rpx !important;
  padding: max(1vh, 8rpx) max(2vw, 12rpx) !important;
  border-radius: 12rpx !important;
  transition: all 0.3s ease !important;
}

/* 修复选中状态的CSS选择器 */
.uni-tabbar__item.uni-tabbar__item--active {
  background: rgba(102, 126, 234, 0.1) !important;
}
/* 添加更具体的选择器 */
.uni-tabbar .uni-tabbar__item--active {
  background: rgba(102, 126, 234, 0.1) !important;
}
/* 添加更多选择器确保覆盖 */
.uni-tabbar__item--active {
  background: rgba(102, 126, 234, 0.1) !important;
}

.uni-tabbar__label {
  font-size: 0.725rem !important;
  font-weight: 600 !important;
  transition: color 0.3s ease !important;
  margin-top: 4rpx !important;
}

/* 响应式设计 */
@media screen and (max-width: 350px) {
  .uni-tabbar__item {
    padding: 6rpx 8rpx !important;
  }
}

@media screen and (max-height: 700px) {
  .uni-tabbar__item {
    padding: 6rpx 10rpx !important;
  }
}
</style>
