import { createSSRApp } from 'vue'
import App from './App.vue'
import { t, setLocale, getLocale } from '@/utils/i18n.js'
// import { initIOSCompatibility } from '@/utils/ios-compatibility.js'
// 引入 hh-router-guard 插件
// import routerGuard from '@/uni_modules/hh-router-guard/src/index'
// import { checkLoginStatus } from '@/api/auth.js'
// import { navigateToLoginWithRedirect } from '@/utils/navigation.js'

export function createApp() {
  const app = createSSRApp(App)
  
  // 全局挂载i18n函数
  app.config.globalProperties.$t = t
  app.config.globalProperties.$setLocale = setLocale
  app.config.globalProperties.$getLocale = getLocale
  
  // 初始化iOS兼容性处理
  // #ifdef H5
  // initIOSCompatibility()
  // #endif
  
  // 安装路由守卫插件
  // app.use(routerGuard, {
  //   // 白名单：无需登录即可访问的页面路径
  //   whiteList: [
  //     '/pages/index/index',      // 首页
  //     '/pages/login/login',      // 登录页
  //     '/pages/login/register',   // 注册页
  //   ],
    
  //   // 自定义登录检查函数
  //   checkLogin: () => {
  //     return checkLoginStatus()
  //   },
    
  //   // 登录页面路径
  //   loginPath: '/pages/login/login',
    
  //   // 未登录时的处理逻辑
  //   loginHandler: (to) => {
  //     console.log('[hh-router-guard] 未登录用户访问受保护页面:', to)
  //     navigateToLoginWithRedirect(to)
  //   },
    
  //   // 错误处理函数
  //   errorHandler: (error) => {
  //     console.error('[hh-router-guard] 路由守卫错误:', error)
  //     uni.showToast({
  //       title: '页面访问出错',
  //       icon: 'none'
  //     })
  //   }
  // })
  
  return {
    app
  }
}
