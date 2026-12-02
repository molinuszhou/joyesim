<template>
  <view class="verification-container">
    <!-- 手机图标 -->
    <view class="phone-icon">
      <view class="phone-outline">
        <view class="phone-screen">
          <view class="code-display">
            <text class="code-char">X</text>
            <text class="code-char">X</text>
            <text class="code-char">-</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 说明文字 -->
    <view class="description">
      <text class="desc-text">{{ t('verification.codeSentTo') }}</text>
      <text class="email-text">1932701733@qq.com</text>
      <text class="desc-text">{{ t('verification.enterCodeTip') }}</text>
    </view>

    <!-- 验证码输入框 -->
    <view class="code-input-container">
      <view 
        v-for="(digit, index) in 4" 
        :key="index"
        class="code-input-box"
        :class="{ active: currentIndex === index, filled: verificationCode[index] }"
        @click="focusInput(index)"
      >
        <text v-if="verificationCode[index]" class="code-digit">{{ verificationCode[index] }}</text>
      </view>
    </view>

    <!-- 隐藏的输入框用于接收输入 -->
    <input
      ref="hiddenInput"
      class="hidden-input"
      v-model="verificationCode"
      maxlength="4"
      @input="handleCodeInput"
      @focus="handleFocus"
      @blur="handleBlur"
    />

    <!-- 按钮区域 -->
    <view class="button-container">
      <button class="resend-button" @click="handleResend">
        <text class="resend-text">{{ t('verification.resendCode') }}</text>
      </button>
      <button class="continue-button" @click="handleContinue" :disabled="!isCodeComplete">
        <text class="continue-text">{{ t('verification.continue') }}</text>
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t } from '@/utils/i18n.js'
import { trackPageView, trackPageHide } from '@/utils/analytics.js'

const verificationCode = ref('')
const currentIndex = ref(0)
const hiddenInput = ref(null)

// 计算验证码是否完整
const isCodeComplete = computed(() => {
  return verificationCode.value.length === 4
})

// 聚焦输入框
const focusInput = (index) => {
  currentIndex.value = index
  nextTick(() => {
    if (hiddenInput.value) {
      hiddenInput.value.focus()
    }
  })
}

// 处理验证码输入
const handleCodeInput = (event) => {
  const value = event.target.value.replace(/\D/g, '').slice(0, 4)
  verificationCode.value = value
  
  // 自动跳转到下一个输入框
  if (value.length < 4 && value.length > currentIndex.value) {
    currentIndex.value = value.length
  }
}

// 处理聚焦
const handleFocus = () => {
  // 聚焦时自动选择所有文本
  if (hiddenInput.value) {
    hiddenInput.value.select()
  }
}

// 处理失焦
const handleBlur = () => {
  currentIndex.value = -1
}

// 重新发送验证码
const handleResend = () => {
  uni.showToast({
    title: t('verification.codeResent'),
    icon: 'success'
  })
}

// 继续按钮
const handleContinue = () => {
  if (verificationCode.value.length === 4) {
    uni.showToast({
      title: t('verification.verificationSuccess'),
      icon: 'success'
    })
    
    // 延迟后返回上一页
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  }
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
.verification-container {
  min-height: 100vh;
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(4vh, 2rem) max(6vw, 2rem);
}

.phone-icon {
  margin-bottom: max(4vh, 2rem);
}

.phone-outline {
  width: max(15vw, 4rem);
  height: max(25vw, 6rem);
  border: 0.125rem solid #1a1a1a;
  border-radius: 1.5rem;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.phone-screen {
  width: 80%;
  height: 60%;
  border: 0.0625rem solid #1a1a1a;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
}

.code-display {
  display: flex;
  gap: 0.25rem;
}

.code-char {
  font-size: 0.75rem;
  color: #1a1a1a;
  font-weight: bold;
}

.description {
  text-align: center;
  margin-bottom: max(4vh, 2rem);
  max-width: 20rem;
}

.desc-text {
  display: block;
  font-size: 0.875rem;
  color: #666;
  line-height: 1.5;
}

.email-text {
  display: block;
  font-size: 0.875rem;
  color: #1a1a1a;
  font-weight: 500;
  margin: 0.25rem 0;
}

.code-input-container {
  display: flex;
  gap: max(2vw, 0.75rem);
  margin-bottom: max(4vh, 2rem);
}

.code-input-box {
  width: max(12vw, 3rem);
  height: max(12vw, 3rem);
  border: 0.125rem solid #e0e0e0;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
  transition: all 0.3s ease;
  cursor: pointer;
  
  &.active {
    border-color: #667eea;
    background: white;
    box-shadow: 0 0 0 0.125rem rgba(102, 126, 234, 0.2);
  }
  
  &.filled {
    border-color: #4CAF50;
    background: white;
  }
}

.code-digit {
  font-size: 1.25rem;
  font-weight: bold;
  color: #1a1a1a;
}

.hidden-input {
  position: absolute;
  left: -9999rem;
  opacity: 0;
  pointer-events: none;
}

.button-container {
  display: flex;
  flex-direction: column;
  gap: max(2vh, 1rem);
  width: 100%;
  max-width: 20rem;
}

.resend-button {
  padding: max(2vh, 0.75rem) max(4vw, 1.5rem);
  background: white;
  border: 0.0625rem solid #1a1a1a;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.resend-text {
  font-size: 0.75rem;
  color: #1a1a1a;
  font-weight: 500;
  text-transform: uppercase;
}

.continue-button {
  padding: max(2.5vh, 1rem) max(4vw, 1.5rem);
  background: #1a1a1a;
  border: none;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:disabled {
    background: #ccc;
    cursor: not-allowed;
  }
  
  &:active:not(:disabled) {
    transform: scale(0.98);
  }
}

.continue-text {
  font-size: 0.875rem;
  color: white;
  font-weight: 500;
  text-transform: uppercase;
}

@media screen and (max-width: 21.875rem) {
  .verification-container {
    padding: 1rem;
  }
  
  .phone-outline {
    width: 3rem;
    height: 5rem;
  }
  
  .code-input-box {
    width: 2.5rem;
    height: 2.5rem;
  }
  
  .code-digit {
    font-size: 1rem;
  }
}

@media screen and (max-height: 43.75rem) {
  .verification-container {
    padding: 1rem 2rem;
  }
  
  .phone-icon {
    margin-bottom: 1.5rem;
  }
  
  .description {
    margin-bottom: 1.5rem;
  }
  
  .code-input-container {
    margin-bottom: 1.5rem;
  }
}
</style> 