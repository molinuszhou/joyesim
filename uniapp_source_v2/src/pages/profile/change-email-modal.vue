<template>
  <view v-if="visible" class="modal-overlay" @click="handleOverlayClick">
    <view class="modal-container" @click.stop>
      <!-- Step 1: Verify old email code -->
      <view v-if="step === 1" class="verification-screen">
        <view class="smartphone-icon">
          <view class="phone-outline">
            <view class="code-input-overlay">
              <text class="code-placeholder">XXX_</text>
            </view>
          </view>
        </view>
        
        <view class="verification-text">
          <text class="verification-desc">{{ t('changeEmail.codeSentTo') }}</text>
          <text class="email-display">{{ currentEmail }}</text>
          <text class="verification-desc">{{ t('changeEmail.enterCodeTip') }}</text>
        </view>
        
                 <view class="code-input-container">
           <input 
             v-for="(item, index) in verificationCode" 
             :key="index" 
             class="code-input-field" 
             v-model="item.num" 
             type="number" 
             inputmode="numeric"
             pattern="[0-9]*"
             maxlength="1" 
             :data-index="index" 
             :focus="item.isfocus"
             @input="handleCodeInput(index, $event)" 
             @keyup="handleCodeKeyup(index, $event)" 
           />
         </view>
        
        <view class="action-buttons action-row">
          <button class="resend-button" :class="{ 'loading': isResendingOldCode }" @click="handleSendOrResendOldCode" :disabled="isResendingOldCode">
            <view v-if="isResendingOldCode" class="loading-overlay">
              <view class="loading-spinner"></view>
            </view>
            <text>{{ hasSentOldCode ? t('auth.resendVerificationCode') : t('auth.getVerificationCode') }}</text>
          </button>
          <button class="continue-button" @click="handleContinueOld" :disabled="!hasSentOldCode">{{ t('changeEmail.continue') }}</button>
        </view>
      </view>
      
      <!-- Step 2: Input new email and send code -->
      <view v-else-if="step === 2" class="email-form">
        <view class="modal-header">
          <text class="modal-title">{{ t('changeEmail.editEmail') }}</text>
          <view class="close-button" @click="$emit('close')">
            <span class="iconfont icon-close"></span>
          </view>
        </view>
        
        <view class="modal-description">
          <text class="desc-text">{{ t('changeEmail.inputNewEmailTip') }}</text>
        </view>
        
        <view class="email-input-container">
          <text class="input-label">{{ t('changeEmail.newEmail') }}</text>
          <input class="email-input" v-model="newEmail" type="email" :placeholder="t('changeEmail.inputNewEmailPlaceholder')" @input="handleEmailInput" />
        </view>
        
        <view class="change-button-container">
          <button class="change-button" @click="handleSendNewEmailCode" :disabled="!isEmailValid">{{ t('changeEmail.confirmChange') }}</button>
        </view>
      </view>

      <!-- Step 3: Verify new email code -->
      <view v-else-if="step === 3" class="verification-screen">
        <view class="verification-text">
          <text class="verification-desc">{{ t('changeEmail.codeSentTo') }}</text>
          <text class="email-display">{{ newEmail }}</text>
          <text class="verification-desc">{{ t('changeEmail.enterCodeTip') }}</text>
        </view>
                 <view class="code-input-container">
           <input 
             v-for="(item, index) in newEmailCode" 
             :key="index" 
             class="code-input-field" 
             v-model="item.num" 
             type="number" 
             inputmode="numeric"
             pattern="[0-9]*"
             maxlength="1" 
             :data-index="index" 
             :focus="item.isfocus"
             @input="handleNewCodeInput(index, $event)" 
             @keyup="handleNewCodeKeyup(index, $event)" 
           />
         </view>
        <view class="action-buttons">
          <button class="resend-button" :class="{ 'loading': isResendingNewCode }" @click="handleResendNewCode" :disabled="isResendingNewCode">
            <view v-if="isResendingNewCode" class="loading-overlay">
              <view class="loading-spinner"></view>
            </view>
            <text>{{ t('changeEmail.resend') }}</text>
          </button>
          <button class="continue-button" @click="handleConfirmNewEmail" :disabled="!isNewCodeComplete">{{ t('changeEmail.continue') }}</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, nextTick, getCurrentInstance } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import { sendChangeEmailCode, verifyChangeEmailCode, sendNewEmailConfirmCode, confirmAndUpdateEmail } from '@/api/auth.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  currentEmail: { type: String, default: '' },
  userId: { type: [String, Number], required: true }
})

const emit = defineEmits(['close', 'email-changed'])

const step = ref(1)
// 使用对象数组，每个对象包含数字和聚焦状态
const verificationCode = ref([
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false }
])
const newEmail = ref('')
// 新邮箱验证码也使用对象数组
const newEmailCode = ref([
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false }
])
const hasSentOldCode = ref(false)
const isResendingOldCode = ref(false)
const isResendingNewCode = ref(false)



const isCodeComplete = computed(() => verificationCode.value.every(d => d.num !== ''))
const isNewCodeComplete = computed(() => newEmailCode.value.every(d => d.num !== ''))
// 更健壮的邮箱校验：支持常见邮箱（qq、163、gmail 等），允许子域名，多级域；
// 限制：不允许本地部分以点开始或结束、不可连续两个点，域名各段不能以连字符开始或结束
const validateEmail = (email) => {
  if (!email || typeof email !== 'string') return false
  const normalized = email.trim()
  // 基础模式：local@domain.tld（tld 至少2位）
  const basicPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
  if (!basicPattern.test(normalized)) return false
  const [local, domain] = normalized.split('@')
  // 本地部分规则
  if (local.startsWith('.') || local.endsWith('.')) return false
  if (local.includes('..')) return false
  // 域名各段规则
  const labels = domain.split('.')
  if (labels.some(label => label.length === 0)) return false
  if (labels.some(label => !/^[A-Za-z0-9-]+$/.test(label))) return false
  if (labels.some(label => label.startsWith('-') || label.endsWith('-'))) return false
  return true
}
const isEmailValid = computed(() => validateEmail(newEmail.value) && newEmail.value !== props.currentEmail)

watch(() => props.visible, async (val) => {
  if (val) {
    // 初始化为第一步，清空数据，不自动发送
    step.value = 1
    hasSentOldCode.value = false
    // 重置验证码数组，第一个输入框获得焦点
    verificationCode.value = [
      { num: '', isfocus: true },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false }
    ]
    newEmailCode.value = [
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false }
    ]
    // 重置存储的上一次值
    previousValues.value = {}
    newEmailPreviousValues.value = {}
    // 重置loading状态
    isResendingOldCode.value = false
    isResendingNewCode.value = false
  }
})

// 存储上一次的值，用于检测删除操作
const previousValues = ref({})

const handleCodeInput = (index, event) => {
  let currentVal = verificationCode.value[index].num
  const previousVal = previousValues.value[index] || ''
  
  // 过滤非数字字符，只保留数字
  currentVal = currentVal.replace(/[^0-9]/g, '')
  
  // 如果过滤后的值与原值不同，更新输入框的值
  if (currentVal !== verificationCode.value[index].num) {
    verificationCode.value[index].num = currentVal
  }
  // 检测是否为删除操作
  if (currentVal.length < previousVal.length && index > 0) {
    // 删除操作：跳转到上一个输入框
    verificationCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index - 1
    })
  } else if (currentVal && index < 5) {
    // 输入操作：跳转到下一个输入框
    verificationCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index + 1
    })
  }
  
  // 更新上一次的值
  previousValues.value[index] = currentVal
}

// 添加删除键处理函数，专门处理空输入框的删除操作
const handleCodeDelete = (index) => {
  // 如果当前输入框为空且不是第一个输入框，跳转到上一个输入框
  if (!verificationCode.value[index].num && index > 0) {
    verificationCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index - 1
    })
  }
}

const handleCodeKeyup = (index, event) => {
  // iOS兼容性处理：如果event或event.key不存在，则调用删除处理函数
  if (!event || event.key === undefined) {
    handleCodeDelete(index)
    return
  }
  if (event.key === 'Backspace') {
    // 调用统一的删除处理函数
    handleCodeDelete(index)
  }
}

// 存储新邮箱验证码上一次的值，用于检测删除操作
const newEmailPreviousValues = ref({})

const handleNewCodeInput = (index, event) => {
  let currentVal = newEmailCode.value[index].num
  const previousVal = newEmailPreviousValues.value[index] || ''
  
  // 过滤非数字字符，只保留数字
  currentVal = currentVal.replace(/[^0-9]/g, '')
  
  // 如果过滤后的值与原值不同，更新输入框的值
  if (currentVal !== newEmailCode.value[index].num) {
    newEmailCode.value[index].num = currentVal
  }
  // 检测是否为删除操作
  if (currentVal.length < previousVal.length && index > 0) {
    // 删除操作：跳转到上一个输入框
    newEmailCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index - 1
    })
  } else if (currentVal && index < 5) {
    // 输入操作：跳转到下一个输入框
    newEmailCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index + 1
    })
  }
  
  // 更新上一次的值
  newEmailPreviousValues.value[index] = currentVal
}

// 添加新邮箱验证码删除键处理函数，专门处理空输入框的删除操作
const handleNewCodeDelete = (index) => {
  // 如果当前输入框为空且不是第一个输入框，跳转到上一个输入框
  if (!newEmailCode.value[index].num && index > 0) {
    newEmailCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index - 1
    })
  }
}

const handleNewCodeKeyup = (index, event) => {
  // iOS兼容性处理：如果event或event.key不存在，则调用删除处理函数
  if (!event || event.key === undefined) {
    handleNewCodeDelete(index)
    return
  }
  if (event.key === 'Backspace') {
    // 调用统一的删除处理函数
    handleNewCodeDelete(index)
  }
}



const handleResendCode = async () => {
  if (!props.currentEmail) return
  const result = await sendChangeEmailCode({ userId: props.userId, email: props.currentEmail })
  if (result && result.success) uni.showToast({ title: t('auth.verificationCodeResent'), icon: 'success' })
  else uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
}

const handleSendOrResendOldCode = async () => {
  if (!props.currentEmail || isResendingOldCode.value) return
  
  isResendingOldCode.value = true
  try {
    const result = await sendChangeEmailCode({ userId: props.userId, email: props.currentEmail })
    if (result && result.success) {
      hasSentOldCode.value = true
      uni.showToast({ title: t('auth.verificationCodeSent'), icon: 'success' })
    } else {
      uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
    }
  } catch (error) {
    uni.showToast({ title: t('error.requestFailed'), icon: 'none' })
  } finally {
    isResendingOldCode.value = false
  }
}

const handleContinueOld = async () => {
  if (!isCodeComplete.value) {
    uni.showToast({ title: t('auth.pleaseEnterVerificationCode'), icon: 'none' })
    return
  }
  const code = verificationCode.value.map(item => item.num).join('')
  const result = await verifyChangeEmailCode({ userId: props.userId, email: props.currentEmail, code })
  if (result && result.success) {
    uni.showToast({ title: t('auth.verificationCodeCorrect'), icon: 'success' })
    step.value = 2
  } else {
    uni.showToast({ title: (result && result.message) || t('auth.verificationCodeIncorrect'), icon: 'none' })
  }
}

const handleEmailInput = () => {}

const handleSendNewEmailCode = async () => {
  if (!isEmailValid.value) return
  const result = await sendNewEmailConfirmCode({ userId: props.userId, newEmail: newEmail.value })
  if (result && result.success) {
    uni.showToast({ title: t('auth.verificationCodeSent'), icon: 'success' })
    // 重置新邮箱验证码数组，第一个输入框获得焦点
    newEmailCode.value = [
      { num: '', isfocus: true },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false },
      { num: '', isfocus: false }
    ]
    // 重置新邮箱验证码的上一次值
    newEmailPreviousValues.value = {}
    step.value = 3
  } else {
    uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
  }
}

const handleResendNewCode = async () => {
  if (!newEmail.value || isResendingNewCode.value) return
  
  isResendingNewCode.value = true
  try {
    const result = await sendNewEmailConfirmCode({ userId: props.userId, newEmail: newEmail.value })
    if (result && result.success) {
      uni.showToast({ title: t('auth.verificationCodeResent'), icon: 'success' })
    } else {
      uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
    }
  } catch (error) {
    uni.showToast({ title: t('error.requestFailed'), icon: 'none' })
  } finally {
    isResendingNewCode.value = false
  }
}

const handleConfirmNewEmail = async () => {
  if (!isNewCodeComplete.value) return
  const code = newEmailCode.value.map(item => item.num).join('')
  const result = await confirmAndUpdateEmail({ userId: props.userId, newEmail: newEmail.value, code })
  if (result && result.success) {
    uni.showToast({ title: t('success.update'), icon: 'success' })
    emit('email-changed', newEmail.value)
    emit('close')
  } else {
    uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
  }
}

const handleOverlayClick = () => emit('close')
</script>

<style lang="scss" scoped>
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
  padding: max(2vh, 1rem);
}

.modal-container {
  background: white;
  border-radius: 1rem;
  width: 100%;
  max-width: max(80vw, 20rem);
  max-height: max(80vh, 25rem);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 max(1vh, 0.5rem) max(3vh, 2rem) rgba(0, 0, 0, 0.3);
}

// Verification Screen Styles
.verification-screen {
  padding: max(4vh, 2rem);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  min-height: max(30vh, 15rem);
}

.smartphone-icon {
  margin-bottom: max(4vh, 2rem);
}

.phone-outline {
  width: max(15vw, 6rem);
  height: max(25vw, 10rem);
  border: 0.125rem solid #1a1a1a;
  border-radius: max(2vw, 1rem);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
}

.code-input-overlay {
  width: 80%;
  height: max(4vh, 1.5rem);
  background: #f8f9fa;
  border: 0.0625rem solid #ddd;
  border-radius: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.code-placeholder {
  font-size: 0.75rem;
  color: #666;
  font-family: monospace;
}

.verification-text {
  margin-bottom: max(4vh, 2rem);
}

.verification-desc {
  display: block;
  font-size: 0.875rem;
  color: #666;
  line-height: 1.5;
  margin-bottom: 0.5rem;
}

.email-display {
  display: block;
  font-size: 0.875rem;
  color: #1a1a1a;
  font-weight: 500;
  margin-bottom: 0.5rem;
}

.code-input-container {
  display: flex;
  gap: max(1vw, 0.5rem);
  margin-bottom: max(4vh, 2rem);
}

.code-input-field {
  width: max(4vw, 2rem);
  height: max(4vw, 2rem);
  border: 0.0625rem solid #ddd;
  border-radius: 0.25rem;
  text-align: center;
  font-size: 1.125rem;
  font-weight: 500;
  background: #f8f9fa;
  color: #1a1a1a;
  
  &:focus {
    border-color: #1a1a1a;
    background: white;
    outline: none;
  }
}

.action-buttons {
  display: flex;
  flex-direction: row;
  gap: max(2vh, 1rem);
  width: 100%;
}

// 行布局：发送与继续同行显示
.action-row {
  flex-direction: row;
  gap: max(2vw, 1rem);
}

.resend-button {
  // padding: max(2vh, 0.75rem) max(4vw, 1.5rem); 
  background: white;
  color: white;
  border: 0.0625rem solid #ddd;
  border-radius: 0.25rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(to right, #667eea8a, #764ba2);
  flex: 2;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  
  &.loading {
    text {
      opacity: 0.7;
    }
  }
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(204, 204, 204, 0.31);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.25rem;
  z-index: 1;
}

.loading-spinner {
  width: 1rem;
  height: 1rem;
  border: 0.125rem solid rgba(255, 255, 255, 0.3);
  border-top: 0.125rem solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.continue-button {
  // padding: max(2.5vh, 1rem) max(4vw, 1.5rem);
  background: linear-gradient(to right, #667eea8a, #764ba2);
  color: white;
  border: none;
  border-radius: 0.25rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  flex: 1;
  &:active {
    transform: scale(0.98);
  }
  
  &[disabled] {
    background: #ccc;
    cursor: not-allowed;
    
    &:active {
      transform: none;
    }
  }
}

// Email Form Styles
.email-form {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem);
  border-bottom: 0.0625rem solid #f0f0f0;
  flex-shrink: 0;
}

.modal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
}

.close-button {
  width: max(6vw, 2rem);
  height: max(6vw, 2rem);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #f8f9fa;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    background: #e9ecef;
  }
  
  .iconfont {
    font-size: 1.25rem;
    color: #666;
  }
}

.modal-description {
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem);
  flex-shrink: 0;
}

.desc-text {
  font-size: 0.875rem;
  color: #666;
  line-height: 1.5;
}

.email-input-container {
  padding: 0 max(4vw, 1.5rem) max(3vh, 1.5rem);
  flex-shrink: 0;
}

.input-label {
  display: block;
  font-size: 0.875rem;
  color: #1a1a1a;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.email-input {
  width: 100%;
  padding: max(1vh, 0.75rem) max(3vw, 1rem);
  background: #f8f9fa;
  border: 0.0625rem solid transparent;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  color: #1a1a1a;
  transition: all 0.3s ease;
  box-sizing: border-box;
  height: max(6vh, 3rem);
  &:focus {
    border-color: #667eea;
    background: white;
    outline: none;
  }
  
  &::placeholder {
    color: #999;
  }
}

.change-button-container {
  padding: 0 max(4vw, 1.5rem) max(3vh, 1.5rem);
  flex-shrink: 0;
}

.change-button {
  width: 100%;
  padding: max(0.25vh, 0.125rem) max(4vw, 1.5rem);
  background: linear-gradient(to right, #667eea8a, #764ba2);
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-sizing: border-box;
  
  &:active {
    transform: scale(0.98);
  }
  
  &[disabled] {
    background: #ccc;
    cursor: not-allowed;
    
    &:active {
      transform: none;
    }
  }
}

@media screen and (max-width: 21.875rem) {
  .modal-container {
    max-width: 95vw;
  }
  
  .verification-screen {
    padding: 1.5rem;
  }
  
  .modal-header {
    padding: 1rem 1.25rem;
  }
  
  .modal-description {
    padding: 1rem 1.25rem;
  }
  
  .email-input-container {
    padding: 0 1.25rem 1rem;
  }
  
  .change-button-container {
    padding: 0 1.25rem 1rem;
  }
}

@media screen and (max-height: 43.75rem) {
  .modal-container {
    max-height: 90vh;
  }
  
  .verification-screen {
    padding: 1.5rem;
  }
  
  .modal-header {
    padding: 1rem 1.5rem;
  }
  
  .modal-description {
    padding: 1rem 1.5rem;
  }
  
  .email-input-container {
    padding: 0 1.5rem 1rem;
  }
  
  .change-button-container {
    padding: 0 1.5rem 1rem;
  }
}
</style> 