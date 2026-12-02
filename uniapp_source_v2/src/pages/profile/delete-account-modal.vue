<template>
  <view v-if="visible" class="modal-overlay" @click="handleOverlayClick">
    <view class="modal-container" @click.stop>
      <!-- 标题 -->
      <view class="modal-header">
        <text class="modal-title">{{ t && t('profile.deleteAccount') || '注销账户' }}</text>
        <view class="close-button" @click="handleClose">
          <span class="iconfont icon-close"></span>
        </view>
      </view>

      <!-- 内容区域 -->
      <view class="modal-content">
        <!-- 第一步：确认注销 -->
        <view v-if="step === 1" class="step-content">
          <view class="warning-icon">
            <image src="/static/img/delete.svg" class="warning-icon-image" />
          </view>
          <text class="warning-title">{{ t && t('profile.deleteAccountConfirm') || '您确定要注销账户吗？' }}</text>
          <text class="warning-description">{{ t && t('profile.deleteAccountWarning') || '注销后，您的账户信息将被永久删除，无法恢复。' }}</text>
          
          <view class="button-group">
            <button class="cancel-button" @click="handleClose">
              {{ t && t('common.cancel') || '取消' }}
            </button>
            <button class="confirm-button" @click="handleConfirmDelete" :disabled="loading">
              {{ loading ? (t && t('common.loading') || '加载中...') : (t && t('profile.confirmDelete') || '确认注销') }}
            </button>
          </view>
        </view>

        <!-- 第二步：输入验证码 -->
        <view v-else-if="step === 2" class="step-content">
          <view class="step-header">
            <text class="step-title">{{ t && t('profile.enterVerificationCode') || '请输入验证码' }}</text>
            <text class="step-subtitle">{{ t && t('profile.verificationCodeSent') || '验证码已发送到您的邮箱' }}</text>
            <text class="email-display">{{ userEmail }}</text>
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

          <view class="button-group">
            <button class="cancel-button" @click="handleBack">
              {{ t && t('common.back') || '返回' }}
            </button>
            <button 
              class="confirm-button" 
              @click="handleVerifyCode"
              :disabled="!isCodeComplete || loading"
            >
              {{ loading ? (t && t('common.loading') || '加载中...') : (t && t('profile.confirmDelete') || '确认注销') }}
            </button>
          </view>

          <view class="resend-section">
            <button class="resend-button" @click="handleResendCode" :disabled="resendLoading">
              {{ resendLoading ? (t && t('common.loading') || '加载中...') : (t && t('profile.sendVerificationCode') || '发送验证码') }}
            </button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { t } from '@/utils/i18n.js'
import { sendDeleteAccountCode, verifyAndDeleteAccount, logout } from '@/api/auth.js'
import { getUserInfo } from '@/api/auth.js'
import "@/static/fonts/iconfont.css"

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['close', 'success'])

// 响应式数据
const step = ref(1) // 1: 确认注销, 2: 输入验证码
const userEmail = ref('')
const verificationCode = ref([
  { num: '', isfocus: true },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false },
  { num: '', isfocus: false }
])
const loading = ref(false)
const resendLoading = ref(false)

// 存储验证码上一次的值，用于检测删除操作
const previousValues = ref({})

// 获取用户邮箱
const getUserEmail = () => {
  try {
    const userInfo = getUserInfo()
    if (userInfo && userInfo.email) {
      userEmail.value = userInfo.email
    } else {
      uni.showToast({
        title: t('error.userInfoNotFound') || '用户信息未找到',
        icon: 'none'
      })
      handleClose()
    }
  } catch (error) {
    console.error('获取用户邮箱失败:', error)
    uni.showToast({
      title: t('error.networkError') || '网络错误',
      icon: 'none'
    })
    handleClose()
  }
}

// 重置弹框状态
const resetModal = () => {
  step.value = 1
  verificationCode.value = [
    { num: '', isfocus: true },
    { num: '', isfocus: false },
    { num: '', isfocus: false },
    { num: '', isfocus: false },
    { num: '', isfocus: false },
    { num: '', isfocus: false }
  ]
  previousValues.value = {}
  loading.value = false
  resendLoading.value = false
}

// 监听弹框显示状态
watch(() => props.visible, (newVal) => {
  if (newVal) {
    resetModal()
    getUserEmail()
  }
})

// 验证码是否完整
const isCodeComplete = computed(() => {
  return verificationCode.value.every(item => item.num !== '')
})

// 获取完整的验证码
const getFullCode = () => {
  return verificationCode.value.map(item => item.num).join('')
}

// 处理验证码输入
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
    // 跳转到上一个输入框
    verificationCode.value.forEach((item, itemKey) => {
      item.isfocus = itemKey === index - 1
    })
  } else if (currentVal && index < 5) {
    // 如果当前输入框有值且不是最后一个，自动跳转到下一个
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

// 处理验证码键盘事件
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


// 处理遮罩层点击
const handleOverlayClick = () => {
  handleClose()
}

// 关闭弹框
const handleClose = () => {
  emit('close')
}

// 确认注销
const handleConfirmDelete = async () => {
  try {
    loading.value = true
    
    // 发送验证码
    const result = await sendDeleteAccountCode(userEmail.value)
    
    if (result && result.success) {
      // 进入验证码输入步骤
      step.value = 2
      uni.showToast({
        title: result.message || t('profile.verificationCodeSent'),
        icon: 'success'
      })
    } else {
      uni.showToast({
        title: result?.message || t('profile.deleteAccountFailed'),
        icon: 'none'
      })
    }
  } catch (error) {
    console.error('发送注销验证码失败:', error)
    uni.showToast({
      title: t('error.networkError'),
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 重新发送验证码
const handleResendCode = async () => {
  try {
    resendLoading.value = true
    
    const result = await sendDeleteAccountCode(userEmail.value)
    
    if (result && result.success) {
      uni.showToast({
        title: result.message || t('auth.verificationCodeResent'),
        icon: 'success'
      })
    } else {
      uni.showToast({
        title: result?.message || t('auth.sendVerificationCodeFailed'),
        icon: 'none'
      })
    }
  } catch (error) {
    console.error('重新发送验证码失败:', error)
    uni.showToast({
      title: t('error.networkError'),
      icon: 'none'
    })
  } finally {
    resendLoading.value = false
  }
}

// 验证验证码并删除账户
const handleVerifyCode = async () => {
  if (!isCodeComplete.value) {
    uni.showToast({
      title: t('auth.pleaseEnterVerificationCode'),
      icon: 'none'
    })
    return
  }

  try {
    loading.value = true
    
    const result = await verifyAndDeleteAccount(userEmail.value, getFullCode())
    
    if (result && result.success) {
      // 清除本地用户信息
      logout()
      
      // 发送登录状态变化事件
      uni.$emit('loginStatusChanged')
      
      uni.showToast({
        title: result.message || t('profile.deleteAccountSuccess'),
        icon: 'success',
        duration: 2000
      })
      
      // 延迟关闭弹框并触发成功事件
      setTimeout(() => {
        emit('success')
      }, 1500)
    } else {
      uni.showToast({
        title: result?.message || t('profile.deleteAccountFailed'),
        icon: 'none'
      })
    }
  } catch (error) {
    console.error('验证验证码失败:', error)
    uni.showToast({
      title: t('error.networkError'),
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 返回上一步
const handleBack = () => {
  step.value = 1
  verificationCode.value = [
    { num: '', isfocus: true },
    { num: '', isfocus: false },
    { num: '', isfocus: false },
    { num: '', isfocus: false },
    { num: '', isfocus: false },
    { num: '', isfocus: false }
  ]
  previousValues.value = {}
}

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
  z-index: 9999;
  padding: max(2vh, 1rem);
}

.modal-container {
  background: white;
  border-radius: 1rem;
  width: 100%;
  max-width: max(90vw, 20rem);
  max-height: max(80vh, 25rem);
  overflow: hidden;
  box-shadow: 0 max(0.5vh, 0.25rem) max(2vh, 1rem) rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  border-bottom: 0.0625rem solid #f0f0f0;
}

.modal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
}

.close-button {
  width: max(3vh, 2rem);
  height: max(3vh, 2rem);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #f5f5f5;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    background: #e8e8e8;
  }
  
  &:active {
    transform: scale(0.95);
  }
}

.close-button .iconfont {
  font-size: 1rem;
  color: #666;
}

.modal-content {
  padding: max(2vh, 1rem) max(4vw, 1.5rem) max(3vh, 1.5rem);
}

.step-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: max(1.5vh, 0.75rem);
}

.warning-icon {
  width: max(6vh, 4rem);
  height: max(6vh, 4rem);
  border-radius: 50%;
  background: #fff5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: max(1vh, 0.5rem);
}

.warning-icon-image {
  width: max(3vh, 2rem);
  height: max(3vh, 2rem);
}

.warning-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: max(0.5vh, 0.25rem);
}

.warning-description {
  font-size: 0.875rem;
  color: #666;
  line-height: 1.5;
  margin-bottom: max(2vh, 1rem);
}

.step-header {
  width: 100%;
  text-align: center;
  margin-bottom: max(2vh, 1rem);
}

.step-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
  display: block;
  margin-bottom: max(0.5vh, 0.25rem);
}

.step-subtitle {
  font-size: 0.875rem;
  color: #666;
  display: block;
  margin-bottom: max(0.5vh, 0.25rem);
}

.email-display {
  font-size: 0.875rem;
  color: #667eea;
  font-weight: 500;
  display: block;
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
    border-color: #667eea;
    background: white;
    outline: none;
  }
}

.resend-section {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: max(2vh, 1rem);
}

.resend-button {
  background: none;
  border: none;
  color: #667eea;
  font-size: 0.875rem;
  cursor: pointer;
  padding: max(0.25vh, 0.125rem) max(2vw, 1rem);
  text-decoration: underline;
  border-radius: 0.25rem;
  transition: all 0.3s ease;
  
  &:hover {
    background: #f8f9fa;
  }
  
  &:disabled {
    color: #999;
    cursor: not-allowed;
    background: none;
  }
}

.button-group {
  display: flex;
  gap: max(2vh, 1rem);
  width: 100%;
  margin-top: max(1vh, 0.5rem);
}

.cancel-button {
  flex: 1;
  padding: 0 max(4vw, 1.5rem);
  background: #f8f9fa;
  color: #666;
  border: none;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
    background: #e8e8e8;
  }
}

.confirm-button {
  flex: 1;
  padding: 0 max(4vw, 1.5rem);
  background: linear-gradient(to right, #ff4757, #ff3742);
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active:not(:disabled) {
    transform: scale(0.98);
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

// 响应式设计
@media screen and (max-width: 21.875rem) {
  .modal-container {
    max-width: 95vw;
    margin: max(1vh, 0.5rem);
  }
  
  .modal-header {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
  
  .modal-content {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem) max(2vh, 1rem);
  }
  
  .warning-icon {
    width: max(5vh, 3rem);
    height: max(5vh, 3rem);
  }
  
  .warning-icon-image {
    width: max(2.5vh, 1.5rem);
    height: max(2.5vh, 1.5rem);
  }
  
  .code-input-field {
    width: max(3.5vw, 1.75rem);
    height: max(3.5vw, 1.75rem);
    font-size: 1rem;
  }
  
  .button-group {
    flex-direction: column;
    gap: max(1vh, 0.5rem);
  }
}

@media screen and (max-height: 43.75rem) {
  .modal-container {
    max-height: 90vh;
  }
  
  .modal-content {
    padding: max(1.5vh, 0.75rem) max(4vw, 1.5rem) max(2vh, 1rem);
  }
  
  .warning-icon {
    width: max(5vh, 3rem);
    height: max(5vh, 3rem);
    margin-bottom: max(0.5vh, 0.25rem);
  }
  
  .warning-icon-image {
    width: max(2.5vh, 1.5rem);
    height: max(2.5vh, 1.5rem);
  }
  
  .code-input-field {
    width: max(3.5vw, 1.75rem);
    height: max(3.5vw, 1.75rem);
    font-size: 1rem;
  }
  
  .warning-title {
    font-size: 1rem;
  }
  
  .warning-description {
    font-size: 0.8rem;
  }
}

// 深色模式支持
@media (prefers-color-scheme: dark) {
  .modal-container {
    background: #2d2d2d;
    color: #fff;
  }
  
  .modal-title {
    color: #fff;
  }
  
  .modal-header {
    border-bottom-color: #444;
  }
  
  .close-button {
    background: #444;
    
    .iconfont {
      color: #ccc;
    }
  }
  
  .warning-title {
    color: #fff;
  }
  
  .warning-description {
    color: #aaa;
  }
  
  .step-title {
    color: #fff;
  }
  
  .step-subtitle {
    color: #aaa;
  }
  
  .verification-input {
    background: #444;
    border-color: #555;
    color: #fff;
    
    &:focus {
      background: #555;
      border-color: #667eea;
    }
  }
  
  .cancel-button {
    background: #444;
    color: #ccc;
    
    &:active {
      background: #555;
    }
  }
}
</style>
