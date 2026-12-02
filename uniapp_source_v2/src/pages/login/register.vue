<template>
  <view class="login-container">
    <!-- Logo区域 -->
    <view class="logo-section">
      <view class="logo" :style="{ backgroundImage: `url(/static/img/logo.jpg)`}">
        <!-- <image class="logo-image" src="/static/img/logo.jpg" mode="aspectFit" /> -->
      </view>
      <text class="welcome-text">{{ t('auth.welcomeRegister') }}</text>
      <text class="subtitle">{{ t('auth.fillRegisterInfo') }}</text>
    </view>

    <!-- 注册表单 -->
    <view class="form-container">
      <view class="form-group">
        <view class="input-wrapper" :class="{ 'focused': usernameFocused }">
          <input 
            type="text" 
            class="form-input" 
            :placeholder="t('auth.usernamePlaceholder')" 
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
            <!-- <View v-if="showPassword" style="width: 1.2em; height: 1.2em;" />
            <Hide v-else style="width: 1.2em; height: 1.2em;" /> -->
            <span v-if="showPassword" style="width: 1.2em; height: 1.2em;" class="iconfont icon-view"></span>
            <span v-else style="width: 1.2em; height: 1.2em;" class="iconfont icon-hide"></span>
          </view>
        </view>
      </view>

      <view class="form-group">
        <view class="input-wrapper" :class="{ 'focused': confirmFocused }">
          <input 
            :type="showConfirm ? 'text' : 'password'" 
            class="form-input" 
            :placeholder="t('auth.confirmPasswordPlaceholder')" 
            v-model="formData.confirmPassword"
            @focus="confirmFocused = true"
            @blur="confirmFocused = false"
          />
          <view class="password-toggle" @click="toggleConfirm">
            <!-- <View v-if="showConfirm" style="width: 1.2em; height: 1.2em;" />
            <Hide v-else style="width: 1.2em; height: 1.2em;" /> -->
            <span v-if="showConfirm" style="width: 1.2em; height: 1.2em;" class="iconfont icon-view"></span>
            <span v-else style="width: 1.2em; height: 1.2em;" class="iconfont icon-hide"></span>
          </view>
        </view>
      </view>

      <!-- 输入邮箱 -->
      <view class="form-group">
        <view class="input-wrapper" :class="{ 'focused': emailFocused }">
          <input 
            type="email" 
            class="form-input" 
            :placeholder="t('auth.emailPlaceholder')" 
            v-model="formData.email"
            @focus="emailFocused = true"
            @blur="emailFocused = false"
          />
        </view>
      </view>

      <!-- 验证码输入 -->
      <view class="form-group">
        <view class="verification-wrapper">
          <view class="input-wrapper verification-input" :class="{ 'focused': verificationFocused }">
            <input 
              type="text" 
              class="form-input" 
              :placeholder="t('auth.verificationCodePlaceholder')" 
              v-model="formData.verificationCode"
              @focus="verificationFocused = true"
              @blur="verificationFocused = false"
              maxlength="6"
            />
          </view>
          <button 
            class="verification-btn" 
            :class="{ 'disabled': countdown > 0 }"
            @click="getVerificationCode"
            :disabled="countdown > 0 || !formData.email"
          >
            <text v-if="countdown === 0">{{ t('auth.getVerificationCode') }}</text>
            <text v-else>{{ t('auth.countdownSeconds', { seconds: countdown }) }}</text>
          </button>
        </view>
      </view>

      <button 
        class="login-btn" 
        :class="{ 'loading': isLoading }"
        @click="handleRegister"
        :disabled="isLoading"
      >
        <text v-if="!isLoading">{{ t('auth.confirm') }}</text>
        <text v-else>{{ t('auth.registering') }}</text>
      </button>
    </view>

    <!-- 返回登录 -->
    <view class="back-login-row">
      <text class="back-login-link" @click="goLogin">{{ t('auth.backToLogin') }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive} from 'vue'
import { onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t } from '@/utils/i18n.js'
// import { View, Hide } from '@element-plus/icons-vue'
import "@/static/fonts/iconfont.css"
import { validateForm } from '@/utils/validator.js'
import { sendVerificationCode, register } from '@/api/auth.js'
import { trackPageView, trackPageHide } from '@/utils/analytics.js'

const formData = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  email: '',
  verificationCode: ''
})

const usernameFocused = ref(false)
const passwordFocused = ref(false)
const confirmFocused = ref(false)
const emailFocused = ref(false)
const verificationFocused = ref(false)
const showPassword = ref(false)
const showConfirm = ref(false)
const isLoading = ref(false)
const countdown = ref(0)

const togglePassword = () => {
  showPassword.value = !showPassword.value
}
const toggleConfirm = () => {
  showConfirm.value = !showConfirm.value
}

// 获取验证码
const getVerificationCode = async () => {
  if (!formData.email) {
    uni.showToast({ title: t('auth.pleaseEnterEmail'), icon: 'none' })
    return
  }
  
  // 验证邮箱格式
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(formData.email)) {
    uni.showToast({ title: t('auth.invalidEmailFormat'), icon: 'none' })
    return
  }
  
  // 开始倒计时
  countdown.value = 60
  const timer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) {
      clearInterval(timer)
    }
  }, 1000)
  
  try {
    const result = await sendVerificationCode(formData.email)
    
    if (result.success) {
      uni.showToast({ title: t('auth.verificationCodeSent'), icon: 'success' })
    } else {
      uni.showToast({ title: result.message || t('auth.sendVerificationCodeFailed'), icon: 'none' })
      // 发送失败时重置倒计时
      countdown.value = 0
      clearInterval(timer)
    }
  } catch (error) {
    console.error('发送验证码错误:', error)
    uni.showToast({ title: t('auth.sendVerificationCodeFailed'), icon: 'none' })
    // 发送失败时重置倒计时
    countdown.value = 0
    clearInterval(timer)
  }
}

const handleRegister = async () => {
  // 表单验证
  const validationRules = {
    username: { type: 'username' },
    password: { type: 'password' },
    email: { type: 'email' }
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
  
  if (formData.password !== formData.confirmPassword) {
    uni.showToast({ title: t('auth.passwordNotMatch'), icon: 'none' })
    return
  }
  
  if (!formData.verificationCode) {
    uni.showToast({ title: t('auth.pleaseEnterVerificationCode'), icon: 'none' })
    return
  }
  
  if (formData.verificationCode.length < 4) {
    uni.showToast({ title: t('auth.pleaseEnterVerificationCode'), icon: 'none' })
    return
  }
  
  isLoading.value = true
  
  try {
    const registerData = {
      username: formData.username,
      password: formData.password,
      email: formData.email,
      register_type: 'email',
      verification_code: formData.verificationCode
    }
    
    const result = await register(registerData)
    
    if (result.success) {
      uni.showToast({ title: t('auth.registerSuccess'), icon: 'success' })
      setTimeout(() => {
        uni.redirectTo({ url: '/pages/login/login' })
      }, 1200)
    } else {
      uni.showToast({ title: result.message || t('auth.registerFailed'), icon: 'none' })
    }
  } catch (error) {
    console.error('注册错误:', error)
    uni.showToast({ title: t('auth.registerFailed'), icon: 'none' })
  } finally {
    isLoading.value = false
  }
}

const goLogin = () => {
  uni.redirectTo({ url: '/pages/login/login' })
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

<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  width: 100vw;
  box-sizing: border-box;
  padding: max(4vh, 32rpx) max(4vw, 32rpx) max(2vh, 24rpx);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}
.logo-section {
  width: 100%;
  text-align: center;
  margin-bottom: 5vh;
  animation: fadeInUp 0.6s ease forwards;
}
.logo {
  width: min(22vw, 160rpx);
  min-width: 64rpx;
  height: min(22vw, 160rpx);
  min-height: 64rpx;
  margin: 0 auto max(3vh, 24rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  overflow: hidden;
  box-shadow: 0 2vh 4vh rgba(102, 126, 234, 0.3);
  background-size: cover;
  background-position: center center;
}
.logo-image {
  width: 100%;
  height: 100%;
  border-radius: 40rpx;
}
.welcome-text {
  font-size: min(8vw, 56rpx);
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 12rpx;
  display: block;
}
.subtitle {
  font-size: min(5vw, 32rpx);
  color: #666;
  display: block;
}
.form-container {
  width: 100%;
  max-width: 480px;
  min-width: 200px;
  animation: fadeInUp 0.6s ease 0.2s both;
}
.form-group {
  margin-bottom: max(32rpx, 3vh);
}
.input-wrapper {
  position: relative;
  background: #f8f9fa;
  border-radius: 0.5rem;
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
  font-size: min(5vw, 32rpx);
  color: #1a1a1a;
  outline: none;
  &::placeholder {
    color: #999;
  }
}
.password-toggle {
  position: absolute;
  right: max(24rpx, 2vw);
  top: 50%;
  transform: translateY(-50%);
  padding: 8rpx;
  cursor: pointer;
}

.verification-wrapper {
  display: flex;
  gap: max(16rpx, 1.5vw);
  align-items: stretch;
}

.verification-input {
  flex: 1;
}

.verification-btn {
  padding: 0 max(24rpx, 2vw);
  background: linear-gradient(135deg, #667eea8a, #764ba2);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: min(4vw, 28rpx);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
  min-width: max(120rpx, 10vw);
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:active {
    transform: translateY(2rpx);
    opacity: 0.9;
  }
  
  &.disabled {
    background: #ccc;
    cursor: not-allowed;
    opacity: 0.6;
    
    &:active {
      transform: none;
    }
  }
}
.login-btn {
  width: 100%;
  // padding: 0.2rem;
  background: linear-gradient(135deg, #667eea8a, #764ba2);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: min(6vw, 36rpx);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: max(24rpx, 2vh);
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
.back-login-row {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  margin-top: 40rpx;
  margin-bottom: 0;
  animation: fadeInUp 0.6s ease 0.4s both;
}
.back-login-link {
  color: #667eea;
  font-size: 28rpx;
  text-decoration: underline;
  cursor: pointer;
  padding-right: 4vw;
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
    min-width: 48rpx;
    min-height: 48rpx;
  }
  .verification-wrapper {
    flex-direction: column;
    gap: max(12rpx, 1vh);
  }
  .verification-btn {
    min-width: auto;
    width: 100%;
    padding: max(16rpx, 1.5vh) max(24rpx, 2vw);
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
    min-width: 48rpx;
    min-height: 48rpx;
  }
}
</style> 