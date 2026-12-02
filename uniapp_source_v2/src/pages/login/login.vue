<template>
  <view class="login-container">
    <!-- Logo区域 -->
    <view class="logo-section">
      <view class="logo">
        <image class="logo-image" :src="logoSrc" mode="aspectFill" />
      </view>
      <text class="welcome-text">{{ t('auth.welcomeBack') }}</text>
      <text class="subtitle">{{ t('auth.loginAccount') }}</text>
    </view>

    <!-- 登录表单 -->
    <view class="form-container">
      <view class="form-group">
        <view class="input-wrapper" :class="{ 'focused': usernameFocused }">
          <input 
            type="text" 
            class="form-input" 
            :placeholder="t('login.usernamePlaceholder')" 
            v-model="formData.username"
            @focus="usernameFocused = true"
            @blur="usernameFocused = false"
          />
        </view>
      </view>

      <view class="form-group">
        <view class="input-wrapper" :class="{ 'focused': passwordFocused }">
          <input 
            :type="showPassword ? 'text' : 'password'" 
            class="form-input" 
            :placeholder="t('auth.passwordPlaceholder')" 
            v-model="formData.password"
            @focus="passwordFocused = true"
            @blur="passwordFocused = false"
          />
          <view class="password-toggle" @click="togglePassword">
            <!-- <text class="toggle-icon">{{ showPassword ? '🙈' : '👁️' }}</text> -->
            <!-- <View v-if="showPassword" style="width: 1.2em; height: 1.2em;" />
            <Hide v-else style="width: 1.2em; height: 1.2em;" /> -->

            <span v-if="showPassword" style="width: 1.2em; height: 1.2em;" class="iconfont icon-view"></span>
            <span v-else style="width: 1.2em; height: 1.2em;" class="iconfont icon-hide"></span>
          </view>
        </view>
      </view>

      <button 
        class="login-btn" 
        :class="{ 'loading': isLoading }"
        @click="handleLogin"
        :disabled="isLoading"
      >
        <text v-if="!isLoading">{{ t('auth.login') }}</text>
        <text v-else>{{ t('auth.loggingIn') }}</text>
      </button>
    </view>

    <!-- 忘记密码和注册 -->
    <view class="forgot-register-row">
      <text class="forgot-link" @click="forgotPassword">{{ t('auth.forgotPassword') }}</text>
      <text class="register-link" @click="goRegister">{{ t('auth.registerNow') }}</text>
    </view>

    <!-- 分割线 -->
    <!-- <view class="divider">
      <view class="divider-line"></view>
      <text class="divider-text">{{ t('auth.orLoginWith') }}</text>
      <view class="divider-line"></view>
    </view> -->

    <!-- 社交登录 -->
    <view v-if="false" class="social-login">
      <view class="apple-login-btn" @click="socialLogin('apple')">
        <image class="apple-icon" src="/static/img/apple_login.png" mode="aspectFit"></image>
      </view>
      <!-- <view class="social-btn" @click="socialLogin('message')">
        <text class="social-icon iconfont icon-duanxin"></text>
        <text class="social-text">{{ t('auth.smsLogin') }}</text>
      </view>
      <view class="social-btn" @click="socialLogin('wechat')">
        <text class="social-icon">💬</text>
      </view>
      <view class="social-btn" @click="socialLogin('qq')">
        <text class="social-icon">🐧</text>
      </view>
      <view class="social-btn" @click="socialLogin('weibo')">
        <text class="social-icon">📱</text>
      </view> -->
    </view>
  </view>

  <!-- 忘记密码模态框 -->
  <view class="modal-overlay" v-if="showForgotPasswordModal" @click="closeForgotPasswordModal">
    <view class="modal-content" @click.stop>
      <view class="modal-header">
        <text class="modal-title">{{ t('auth.forgotPasswordTitle') }}</text>
      </view>
      
      <view class="modal-body">
        <!-- <view class="forgot-password-icon">
          <view class="lock-icon">
            <view class="lock-body"></view>
            <view class="lock-keyhole"></view>
          </view>
          <view class="input-field-icon">
            <view class="input-outline"></view>
            <view class="input-content">
              <text class="masked-text">XX_</text>
            </view>
          </view>
        </view> -->
        
        <view class="forgot-password-desc" v-html="forgotPasswordDescHtml"></view>
        
        <!-- 邮箱输入 -->
        <view class="form-group" v-if="!showVerificationCodeInput" :key="'email-input'">
          <view class="input-wrapper" :class="{ 'focused': forgotEmailFocused }">
            <input 
              type="email" 
              class="form-input" 
              :placeholder="t('auth.emailPlaceholder')" 
              v-model="forgotPasswordData.email"
              @focus="forgotEmailFocused = true"
              @blur="forgotEmailFocused = false"
            />
          </view>
        </view>
        
        <!-- 验证码输入 -->
        <view class="form-group" v-if="showVerificationCodeInput" :key="'verification-input'">
          <view class="input-wrapper verification-code-input" :class="{ 'focused': verificationCodeFocused }">
            <input 
              type="number" 
              class="form-input" 
              :placeholder="t('auth.verificationCodePlaceholder')" 
              v-model="forgotPasswordData.verificationCode"
              @focus="verificationCodeFocused = true"
              @blur="verificationCodeFocused = false"
              @input="onVerificationCodeInput"
              maxlength="6"
              inputmode="numeric"
            />
          </view>
        </view>
        
        <button 
          class="modal-btn" 
          :class="{ 'loading': forgotPasswordLoading }"
          @click="handleForgotPassword"
          :disabled="forgotPasswordLoading"
        >
          <text v-if="!forgotPasswordLoading">
            {{ showVerificationCodeInput ? t('auth.confirm') : t('auth.continue') }}
          </text>
          <text v-else>{{ t('common.loading') }}</text>
        </button>
      </view>
    </view>
  </view>

  <!-- 重置密码模态框 -->
  <view class="modal-overlay" v-if="showResetPasswordModal" @click="closeResetPasswordModal">
    <view class="modal-content" @click.stop>
      <view class="modal-header">
        <text class="modal-title">{{ t('auth.resetPasswordTitle') }}</text>
      </view>
      
      <view class="modal-body">
        <view class="form-group">
          <view class="input-wrapper" :class="{ 'focused': newPasswordFocused }">
            <input 
              :type="showNewPassword ? 'text' : 'password'" 
              class="form-input" 
              :placeholder="t('auth.enterNewPassword')" 
              v-model="resetPasswordData.newPassword"
              @focus="newPasswordFocused = true"
              @blur="newPasswordFocused = false"
            />
            <view class="password-toggle" @click="toggleNewPassword">
              <span v-if="showNewPassword" style="width: 1.2em; height: 1.2em;" class="iconfont icon-view"></span>
              <span v-else style="width: 1.2em; height: 1.2em;" class="iconfont icon-hide"></span>
            </view>
          </view>
        </view>
        
        <view class="form-group">
          <view class="input-wrapper" :class="{ 'focused': confirmNewPasswordFocused }">
            <input 
              :type="showConfirmNewPassword ? 'text' : 'password'" 
              class="form-input" 
              :placeholder="t('auth.confirmNewPassword')" 
              v-model="resetPasswordData.confirmNewPassword"
              @focus="confirmNewPasswordFocused = true"
              @blur="confirmNewPasswordFocused = false"
            />
            <view class="password-toggle" @click="toggleConfirmNewPassword">
              <span v-if="showConfirmNewPassword" style="width: 1.2em; height: 1.2em;" class="iconfont icon-view"></span>
              <span v-else style="width: 1.2em; height: 1.2em;" class="iconfont icon-hide"></span>
            </view>
          </view>
        </view>
        
        <button 
          class="modal-btn" 
          :class="{ 'loading': resetPasswordLoading }"
          @click="handleResetPassword"
          :disabled="resetPasswordLoading"
        >
          <text v-if="!resetPasswordLoading">{{ t('auth.confirm') }}</text>
          <text v-else>{{ t('common.loading') }}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t, getLocale } from '@/utils/i18n.js'
import { login, wechatLogin, appleLogin, checkLoginStatus, sendResetPasswordCode, verifyCode, resetPassword } from '@/api/auth.js'
import { validateForm } from '@/utils/validator.js'
import { navigateAfterLogin } from '@/utils/navigation.js'
// import { View, Hide} from '@element-plus/icons-vue'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import { trackPageView, trackPageHide } from '@/utils/analytics.js'

// 响应式数据
const formData = reactive({
  username: '',
  password: ''
})

const logoSrc = ref('/static/img/logo.png')

const usernameFocused = ref(false)
const passwordFocused = ref(false)
const showPassword = ref(false)
const isLoading = ref(false)

// 忘记密码相关
const showForgotPasswordModal = ref(false)
const showResetPasswordModal = ref(false)
const forgotPasswordData = reactive({
  email: '',
  verificationCode: ''
})
const resetPasswordData = reactive({
  newPassword: '',
  confirmNewPassword: ''
})
const forgotEmailFocused = ref(false)
const verificationCodeFocused = ref(false)
const newPasswordFocused = ref(false)
const confirmNewPasswordFocused = ref(false)
const showNewPassword = ref(false)
const showConfirmNewPassword = ref(false)
const forgotPasswordLoading = ref(false)
const resetPasswordLoading = ref(false)
const showVerificationCodeInput = ref(false)

// 计算属性
const forgotPasswordDescHtml = computed(() => {
  const desc = t('auth.forgotPasswordDesc')
  const locale = getLocale()
  
  if (locale === 'zh-CN') {
    return desc.replace('我们将', '<span class="highlight">我们将</span>')
  } else if (locale === 'zh-TW') {
    return desc.replace('我們將', '<span class="highlight">我們將</span>')
  } else {
    return desc.replace('we will', '<span class="highlight">we will</span>')
  }
})

// 页面加载时处理重定向参数
onMounted(() => {
  // 获取重定向参数
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  const redirect = currentPage.options?.redirect
  
  // 如果有重定向参数，保存到本地
  if (redirect) {
    uni.setStorageSync('login_redirect', redirect)
  }
})

// 切换密码显示
const togglePassword = () => {
  showPassword.value = !showPassword.value
}

// 处理登录
const handleLogin = async () => {
  // 表单验证
  const validationRules = {
    username: { type: 'username' },
    password: { type: 'password' }
  }
  
  const validation = validateForm(formData, validationRules)
  
  if (!validation.isValid) {
    const firstError = Object.values(validation.errors)[0]
    uni.showToast({
      title: firstError,
      icon: 'none'
    })
    return
  }

  isLoading.value = true

  try {
    const result = await login(formData.username, formData.password)
    if (result.success) {
      uni.showToast({
        title: t('auth.loginSuccess'),
        icon: 'success'
      })

      // 登录成功后处理跳转
      setTimeout(() => {
        // 发送登录状态变化事件
        uni.$emit('loginStatusChanged')
        
        // 检查是否有重定向页面
        const redirect = uni.getStorageSync('login_redirect')
        if (redirect) {
          // 清除重定向参数
          uni.removeStorageSync('login_redirect')
        }
        // 使用智能跳转函数
        navigateAfterLogin(redirect)
      }, 1000)
    } else {
      uni.showToast({
        title: result.message || t('auth.loginFailed'),
        icon: 'none'
      })
    }
  } catch (error) {
    console.error('登录错误:', error)
    uni.showToast({
      title: t('auth.loginError'),
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 忘记密码
const forgotPassword = () => {
  showForgotPasswordModal.value = true
}

// 关闭忘记密码模态框
const closeForgotPasswordModal = () => {
  showForgotPasswordModal.value = false
  forgotPasswordData.email = ''
  forgotPasswordData.verificationCode = ''
  forgotEmailFocused.value = false
  verificationCodeFocused.value = false
  showVerificationCodeInput.value = false
}

// 关闭重置密码模态框
const closeResetPasswordModal = () => {
  showResetPasswordModal.value = false
  resetPasswordData.newPassword = ''
  resetPasswordData.confirmNewPassword = ''
  newPasswordFocused.value = false
  confirmNewPasswordFocused.value = false
  showNewPassword.value = false
  showConfirmNewPassword.value = false
}

// 切换新密码显示
const toggleNewPassword = () => {
  showNewPassword.value = !showNewPassword.value
}

// 切换确认新密码显示
const toggleConfirmNewPassword = () => {
  showConfirmNewPassword.value = !showConfirmNewPassword.value
}

// 处理验证码输入
const onVerificationCodeInput = (event) => {
  // 只允许输入数字
  const value = event.detail.value.replace(/\D/g, '')
  forgotPasswordData.verificationCode = value.slice(0, 6)
}

// 处理忘记密码
const handleForgotPassword = async () => {
  if (!showVerificationCodeInput.value) {
    // 第一步：发送验证码
    if (!forgotPasswordData.email) {
      uni.showToast({ title: t('auth.pleaseEnterEmail'), icon: 'none' })
      return
    }
    
    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(forgotPasswordData.email)) {
      uni.showToast({ title: t('auth.invalidEmailFormat'), icon: 'none' })
      return
    }
    
    forgotPasswordLoading.value = true
    
    try {
      const result = await sendResetPasswordCode(forgotPasswordData.email)
      
      if (result.success) {
        showVerificationCodeInput.value = true
        uni.showToast({ title: t('auth.verificationCodeSent'), icon: 'success' })
        
        // 自动聚焦到验证码输入框
        setTimeout(() => {
          verificationCodeFocused.value = true
        }, 100)
      } else {
        uni.showToast({ title: result.message || t('auth.sendVerificationCodeFailed'), icon: 'none' })
      }
    } catch (error) {
      console.error('发送验证码错误:', error)
      uni.showToast({ title: t('auth.sendVerificationCodeFailed'), icon: 'none' })
    } finally {
      forgotPasswordLoading.value = false
    }
  } else {
    // 第二步：验证验证码
    if (!forgotPasswordData.verificationCode) {
      uni.showToast({ title: t('auth.pleaseEnterVerificationCode'), icon: 'none' })
      return
    }
    
    if (forgotPasswordData.verificationCode.length < 4) {
      uni.showToast({ title: t('auth.pleaseEnterVerificationCode'), icon: 'none' })
      return
    }
    
    forgotPasswordLoading.value = true
    
    try {
      const result = await verifyCode(forgotPasswordData.email, forgotPasswordData.verificationCode, 'reset_password')
      
      if (result.success) {
        uni.showToast({ title: t('auth.verificationCodeCorrect'), icon: 'success' })
        
        // 验证成功后关闭忘记密码模态框，打开重置密码模态框
        setTimeout(() => {
          showForgotPasswordModal.value = false
          showResetPasswordModal.value = true
        }, 1500)
      } else {
        uni.showToast({ title: result.message || t('auth.verificationCodeIncorrect'), icon: 'none' })
      }
    } catch (error) {
      console.error('验证验证码错误:', error)
      uni.showToast({ title: t('auth.verificationCodeIncorrect'), icon: 'none' })
    } finally {
      forgotPasswordLoading.value = false
    }
  }
}

// 处理重置密码
const handleResetPassword = async () => {
  if (!resetPasswordData.newPassword) {
    uni.showToast({ title: t('auth.pleaseEnterPassword'), icon: 'none' })
    return
  }
  
  if (resetPasswordData.newPassword.length < 6) {
    uni.showToast({ title: t('auth.passwordAtLeast6'), icon: 'none' })
    return
  }
  
  if (resetPasswordData.newPassword !== resetPasswordData.confirmNewPassword) {
    uni.showToast({ title: t('auth.passwordNotMatch'), icon: 'none' })
    return
  }
  
  resetPasswordLoading.value = true
  
  try {
    const result = await resetPassword(
      forgotPasswordData.email, 
      forgotPasswordData.verificationCode, 
      resetPasswordData.newPassword
    )
    
    if (result.success) {
      showResetPasswordModal.value = false
      uni.showToast({ title: t('auth.resetPasswordSuccess'), icon: 'success' })
    } else {
      uni.showToast({ title: result.message || t('auth.resetPasswordFailed'), icon: 'none' })
    }
  } catch (error) {
    console.error('重置密码错误:', error)
    uni.showToast({ title: t('auth.resetPasswordFailed'), icon: 'none' })
  } finally {
    resetPasswordLoading.value = false
  }
}

// 社交登录
const socialLogin = async (platform) => {
  const platformNames = {
    'message': t('auth.smsLogin'),
    'wechat': t('auth.wechatLogin'),
    'qq': t('auth.qqLogin'),
    'weibo': t('auth.weiboLogin'),
    'apple': t('auth.appleLogin')
  }
  
  if (platform === 'wechat') {
    try {
      isLoading.value = true
      const result = await wechatLogin()
      
      if (result.success) {
        uni.showToast({
          title: t('auth.wechatLoginSuccess'),
          icon: 'success'
        })
        
        setTimeout(() => {
          // 发送登录状态变化事件
          uni.$emit('loginStatusChanged')
          
          uni.switchTab({
            url: '/pages/index/index'
          })
        }, 1000)
      } else {
        uni.showToast({
          title: result.message || t('auth.wechatLoginFailed'),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('微信登录错误:', error)
      uni.showToast({
        title: t('auth.wechatLoginFailed'),
        icon: 'none'
      })
    } finally {
      isLoading.value = false
    }
  } else if (platform === 'apple') {
    try {
      isLoading.value = true
      const result = await appleLogin()
      
      if (result.success) {
        uni.showToast({
          title: result.message || t('auth.appleLoginSuccess') || 'Apple登录成功',
          icon: 'success'
        })
        
        setTimeout(() => {
          // 发送登录状态变化事件
          uni.$emit('loginStatusChanged')
          
          // 检查是否有重定向页面
          const redirect = uni.getStorageSync('login_redirect')
          if (redirect) {
            // 清除重定向参数
            uni.removeStorageSync('login_redirect')
          }
          // 使用智能跳转函数
          navigateAfterLogin(redirect)
        }, 1000)
      } else {
        uni.showToast({
          title: result.message || t('auth.appleLoginFailed') || 'Apple登录失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('Apple登录错误:', error)
      const errorMessage = error.message || t('auth.appleLoginFailed') || 'Apple登录失败'
      uni.showToast({
        title: errorMessage,
        icon: 'none'
      })
    } finally {
      isLoading.value = false
    }
  } else {
    uni.showToast({
      title: t('auth.featureDeveloping', { platform: platformNames[platform] }),
      icon: 'none'
    })
  }
}

const goRegister = () => {
  uni.navigateTo({ url: '/pages/login/register' })
}

// 页面显示时追踪
onPageShow(() => {
  trackPageView()
})

// 页面隐藏时追踪
onPageHide(() => {
  trackPageHide()
})
</script>
<style lang="scss">
.uni-input-wrapper{
  .input-placeholder {
    letter-spacing: normal !important;
  }
}
</style>
<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  width: 100vw;
  box-sizing: border-box;
  padding: 6vh 6vw 4vh;
  display: flex;
  flex-direction: column;
  justify-content: center; // 垂直居中
  align-items: center;     // 水平居中
  overflow: hidden;        // 防止溢出
}

body, page, uni-page-body {
  width: 100vw;
  min-height: 100vh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.logo-section {
  width: 100%;
  text-align: center;
  margin-bottom: 5vh;
  animation: fadeInUp 0.6s ease forwards;
}

.logo {
  width: 20vw;
  max-width: 160rpx;
  min-width: 80rpx;
  height: 20vw;
  max-height: 160rpx;
  min-height: 80rpx;
  margin: 0 auto 4vh;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  overflow: hidden;
  box-shadow: 0 2vh 4vh rgba(102, 126, 234, 0.3);
  background-color: transparent;
  border: none;
}

.logo-image {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  display: block;
  object-fit: cover;
  border: none;
  background-color: transparent;
  mask-image: radial-gradient(white, black);
  -webkit-mask-image: -webkit-radial-gradient(white, black);
  transform: translateZ(0);
}

.welcome-text {
  font-size: 56rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 16rpx;
  display: block;
}

.subtitle {
  font-size: 32rpx;
  color: #666;
  display: block;
}

.form-container {
  width: 100%;
  max-width: 480px;
  min-width: 240px;
  animation: fadeInUp 0.6s ease 0.2s both;
}

.form-group {
  margin-bottom: 48rpx;
  animation: slideInUp 0.3s ease;
}

.input-wrapper {
  position: relative;
  background: #f8f9fa;
  border-radius: 24rpx;
  border: 4rpx solid transparent;
  transition: all 0.3s ease;
  
  &.focused {
    border-color: #667eea;
    background: white;
    box-shadow: 0 0 0 8rpx rgba(102, 126, 234, 0.1);
    transform: scale(1.02);
  }
}

.form-input {
  width: 100%;
  padding: 0.6rem 40rpx;
  border: none;
  background: transparent;
  font-size: 32rpx;
  color: #1a1a1a;
  outline: none;
  
  &::placeholder {
    color: #999;
  }
}

.password-toggle {
  position: absolute;
  right: 32rpx;
  top: 50%;
  transform: translateY(-50%);
  padding: 8rpx;
  cursor: pointer;
}

.toggle-icon {
  font-size: 36rpx;
  color: #222;
  vertical-align: middle;
  display: flex;
  align-items: center;
}

.login-btn {
  width: 100%;
  // padding: 0.2rem;
  background: linear-gradient(135deg, #667eea8a, #764ba2);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: 36rpx;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 40rpx;
  box-shadow: 0 20rpx 40rpx rgba(102, 126, 234, 0.3);
  
  &:active {
    transform: translateY(4rpx);
    box-shadow: 0 10rpx 20rpx rgba(102, 126, 234, 0.3);
  }
  
  &.loading {
    opacity: 0.8;
    pointer-events: none;
  }
}

.forgot-password {
  text-align: center;
  margin-top: 40rpx;
  animation: fadeInUp 0.6s ease 0.4s both;
}

.forgot-link {
  color: #667eea;
  font-size: 28rpx;
  text-decoration: none;
}

.divider {
  display: flex;
  align-items: center;
  margin: 60rpx 0;
  animation: fadeInUp 0.6s ease 0.5s both;
}

.divider-line {
  flex: 1;
  height: 2rpx;
  background: #e0e0e0;
}

.divider-text {
  padding: 0 30rpx;
  color: #999;
  font-size: 28rpx;
}

.social-login {
  display: flex;
  flex-direction: column;
  gap: 30rpx;
  justify-content: center;
  align-items: center;
  width: 100%;
  animation: fadeInUp 0.6s ease 0.6s both;
}

.apple-login-btn {
  width: 100rpx;
  height: 100rpx;
  background: #ffffff;
  border: 2rpx solid #d0d0d0;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 1rem;
  &:active {
    background: #f5f5f5;
    transform: scale(0.98);
  }
}

.apple-icon {
  width: 48rpx;
  height: 48rpx;
  flex-shrink: 0;
}

.social-btn {
  width: 100rpx;
  height: 100rpx;
  border: 4rpx solid #e0e0e0;
  border-radius: 24rpx;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    border-color: #667eea;
    transform: translateY(-4rpx);
  }
}

.social-icon {
  font-size: 40rpx;
}

.forgot-register-row {
  display: flex;
  flex-direction: row;
  justify-content: space-around;
  align-items: center;
  width: 100%;
  margin-top: 40rpx;
  margin-bottom: 0;
  animation: fadeInUp 0.6s ease 0.4s both;
}
.forgot-link, .register-link {
  font-size: 28rpx;
  color: #667eea;
  cursor: pointer;
  text-decoration: none;
}
.register-link {
  color: #764ba2;
  text-decoration: underline;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(60rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 适配不同屏幕尺寸 */
@media screen and (max-width: 350px) {
  .login-container {
    padding: 2vh 2vw 2vh;
  }
  .logo-section {
    margin-bottom: 4vh;
  }
  .logo {
    width: 16vw;
    height: 16vw;
    min-width: 60rpx;
    min-height: 60rpx;
  }
}

@media screen and (max-height: 700px) {
  .login-container {
    padding: 2vh 4vw 2vh;
  }
  .logo-section {
    margin-bottom: 4vh;
  }
  .logo {
    width: 16vw;
    height: 16vw;
    min-width: 60rpx;
    min-height: 60rpx;
  }
}

// 模态框样式
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

.modal-content {
  background: white;
  border-radius: 0.5rem;
  width: 90%;
  // max-width: 480rpx;
  max-height: 80vh;
  overflow: hidden;
  animation: slideUp 0.3s ease;
}

.modal-header {
  padding: max(32rpx, 3vh) max(32rpx, 3vw) max(16rpx, 1.5vh);
  text-align: center;
  border-bottom: 2rpx solid #f0f0f0;
}

.modal-title {
  font-size: min(6vw, 36rpx);
  font-weight: 600;
  color: #1a1a1a;
}

.modal-body {
  padding: max(32rpx, 3vh) max(32rpx, 3vw);
}

.forgot-password-icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: max(32rpx, 3vh);
}

.lock-icon {
  position: relative;
  width: min(20vw, 120rpx);
  height: min(20vw, 120rpx);
  margin-bottom: max(16rpx, 1.5vh);
}

.lock-body {
  width: 100%;
  height: 100%;
  border: 4rpx solid #1a1a1a;
  border-radius: 50%;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: -20%;
    left: 50%;
    transform: translateX(-50%);
    width: 40%;
    height: 40%;
    border: 4rpx solid #1a1a1a;
    border-radius: 50%;
    background: white;
  }
}

.lock-keyhole {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20%;
  height: 20%;
  border: 3rpx solid #1a1a1a;
  border-radius: 50%;
  
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 40%;
    height: 40%;
    border: 3rpx solid #1a1a1a;
    border-radius: 50%;
  }
}

.input-field-icon {
  position: relative;
  width: min(30vw, 180rpx);
  height: min(8vw, 48rpx);
}

.input-outline {
  width: 100%;
  height: 100%;
  border: 3rpx solid #1a1a1a;
  border-radius: 8rpx;
  background: white;
}

.input-content {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.masked-text {
  font-size: min(4vw, 24rpx);
  color: #1a1a1a;
  font-family: monospace;
}

.forgot-password-desc {
  font-size: min(4vw, 28rpx);
  color: #666;
  line-height: 1.5;
  text-align: center;
  margin-bottom: max(32rpx, 3vh);
  
  .highlight {
    color: #667eea;
    font-weight: 600;
  }
}

.modal-btn {
  width: 100%;
  // padding: 0.5rem 0.5rem;
  padding: 0.2rem 0.5rem;
  background: linear-gradient(135deg, #667eea8a, #764ba2);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: min(5vw, 32rpx);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: max(24rpx, 2vh);
  
  &:active {
    transform: translateY(2rpx);
    opacity: 0.9;
  }
  
  &.loading {
    opacity: 0.8;
    pointer-events: none;
  }
}

.verification-code-input {
  .form-input {
    text-align: center;
    font-size: min(6vw, 36rpx);
    font-weight: 600;
    letter-spacing: 0.5em;
    width: auto;
    &::placeholder {
      font-size: min(4vw, 28rpx);
      font-weight: normal;
      letter-spacing: normal !important;
    }
    .uni-input-wrapper{
      .input-placeholder {
        letter-spacing: normal !important;
      }
    }
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(60rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(30rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media screen and (max-width: 350px) {
  .modal-content {
    width: 95%;
    max-width: none;
  }
  
  .modal-body {
    padding: max(24rpx, 2vh) max(24rpx, 2vw);
  }
  
  .forgot-password-icon {
    margin-bottom: max(24rpx, 2vh);
  }
  
  .lock-icon {
    width: min(18vw, 100rpx);
    height: min(18vw, 100rpx);
  }
  
  .input-field-icon {
    width: min(28vw, 160rpx);
    height: min(7vw, 40rpx);
  }
  
  .verification-code-input {
    .form-input {
      font-size: min(5vw, 32rpx);
      letter-spacing: 0.3em;
      width: auto;
      .uni-input-wrapper{
        .input-placeholder {
          letter-spacing: normal !important;
        }
      }
    }
  }
}

@media screen and (max-height: 700px) {
  .modal-content {
    max-height: 85vh;
  }
  
  .modal-body {
    padding: max(24rpx, 2vh) max(24rpx, 2vw);
  }
  
  .forgot-password-icon {
    margin-bottom: max(20rpx, 2vh);
  }
  
  .lock-icon {
    width: min(16vw, 80rpx);
    height: min(16vw, 80rpx);
    margin-bottom: max(12rpx, 1vh);
  }
  
  .input-field-icon {
    width: min(24vw, 140rpx);
    height: min(6vw, 36rpx);
  }
  
  .verification-code-input {
    .form-input {
      font-size: min(5vw, 30rpx);
      letter-spacing: 0.2em;
      width: auto;
      .uni-input-wrapper{
        .input-placeholder {
          letter-spacing: normal !important;
        }
      }
    }
  }
}
</style> 