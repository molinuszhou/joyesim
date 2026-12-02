<template>
  <view v-if="visible" class="modal-overlay" @click="handleOverlayClick">
    <view class="modal-container" @click.stop>
      <!-- 标题和关闭按钮 -->
      <view class="modal-header">
        <text class="modal-title">{{ t('changePassword.title') }}</text>
        <view class="close-button" @click="$emit('close')">
          <span class="iconfont icon-close"></span>
        </view>
      </view>

      <!-- 说明文字 -->
      <view class="modal-description">
        <text class="desc-text">{{ t('changePassword.desc') }}</text>
      </view>

      <!-- 密码输入框 -->
      <view class="password-fields">
        <!-- 当前密码 -->
        <view class="password-field">
          <text class="field-label">{{ t('changePassword.currentPassword') }}</text>
          <view class="input-container">
            <input 
              class="password-input" 
              :type="showCurrentPassword ? 'text' : 'password'"
              v-model="formData.currentPassword"
              :placeholder="t('changePassword.currentPasswordPlaceholder')"
            />
            <view class="eye-icon" @click="toggleCurrentPassword">
              <span class="iconfont" :class="showCurrentPassword ? 'icon-view' : 'icon-hide'"></span>
            </view>
          </view>
        </view>

        <!-- 新密码 -->
        <view class="password-field">
          <text class="field-label">{{ t('changePassword.newPassword') }}</text>
          <view class="input-container">
            <input 
              class="password-input" 
              :type="showNewPassword ? 'text' : 'password'"
              v-model="formData.newPassword"
              :placeholder="t('changePassword.newPasswordPlaceholder')"
            />
            <view class="eye-icon" @click="toggleNewPassword">
              <span class="iconfont" :class="showNewPassword ? 'icon-view' : 'icon-hide'"></span>
            </view>
          </view>
        </view>

        <!-- 确认新密码 -->
        <view class="password-field">
          <text class="field-label">{{ t('changePassword.confirmNewPassword') }}</text>
          <view class="input-container">
            <input 
              class="password-input" 
              :type="showConfirmPassword ? 'text' : 'password'"
              v-model="formData.confirmPassword"
              :placeholder="t('changePassword.confirmNewPasswordPlaceholder')"
            />
            <view class="eye-icon" @click="toggleConfirmPassword">
              <span class="iconfont" :class="showConfirmPassword ? 'icon-view' : 'icon-hide'"></span>
            </view>
          </view>
        </view>
      </view>

      <!-- 更改按钮 -->
      <view class="change-button-container">
        <button class="change-button" @click="handleChangePassword">{{ t('changePassword.change') }}</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

// 表单数据
const formData = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 密码显示状态
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

const resetForm = () => {
  formData.currentPassword = ''
  formData.newPassword = ''
  formData.confirmPassword = ''
  showCurrentPassword.value = false
  showNewPassword.value = false
  showConfirmPassword.value = false
}

watch(() => props.visible, (val) => {
  if (!val) {
    resetForm()
  }
})

// 切换密码显示
const toggleCurrentPassword = () => {
  showCurrentPassword.value = !showCurrentPassword.value
}

const toggleNewPassword = () => {
  showNewPassword.value = !showNewPassword.value
}

const toggleConfirmPassword = () => {
  showConfirmPassword.value = !showConfirmPassword.value
}

// 处理遮罩层点击
const handleOverlayClick = () => {
  emit('close')
}

// 更改密码
const handleChangePassword = () => {
  // 验证表单
  if (!formData.currentPassword) {
    uni.showToast({
      title: t('changePassword.pleaseCurrentPassword'),
      icon: 'none'
    })
    return
  }
  
  if (!formData.newPassword) {
    uni.showToast({
      title: t('changePassword.pleaseNewPassword'),
      icon: 'none'
    })
    return
  }
  
  if (formData.newPassword.length < 6) {
    uni.showToast({
      title: t('changePassword.passwordAtLeast6'),
      icon: 'none'
    })
    return
  }
  
  if (formData.newPassword !== formData.confirmPassword) {
    uni.showToast({
      title: t('changePassword.passwordNotMatch'),
      icon: 'none'
    })
    return
  }
  
  // 抛出确认事件，由父组件调用接口
  emit('confirm', {
    currentPassword: formData.currentPassword,
    newPassword: formData.newPassword,
    confirmPassword: formData.confirmPassword
  })
}

defineExpose({ resetForm })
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
  padding: max(4vh, 1rem);
  backdrop-filter: blur(4px);
}

.modal-container {
  background: white;
  border-radius: 1rem;
  width: 100%;
  max-width: 25rem;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem) max(2vh, 1rem);
  border-bottom: 0.0625rem solid #f0f0f0;
}

.modal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
}

.close-button {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.95);
  }
}

.close-button .iconfont {
  font-size: 1rem;
  color: #666;
}

.modal-description {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
}

.desc-text {
  font-size: 0.875rem;
  color: #666;
  line-height: 1.5;
}

.password-fields {
  padding: 0 max(4vw, 1.5rem) max(3vh, 1.5rem);
}

.password-field {
  margin-bottom: max(1vh, 0.5rem);
}

.field-label {
  display: block;
  font-size: 0.875rem;
  color: #1a1a1a;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.input-container {
  position: relative;
  display: flex;
  align-items: center;
}

.password-input {
  width: 100%;
  padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  padding-right: 2.5rem;
  background: #f8f9fa;
  border: 0.0625rem solid transparent;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  color: #1a1a1a;
  transition: all 0.3s ease;
  
  &:focus {
    border-color: #667eea;
    background: white;
    outline: none;
  }
  
  &::placeholder {
    color: #999;
  }
}

.eye-icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-size: 1rem;
  cursor: pointer;
  padding: 0.25rem;
  transition: color 0.3s ease;
  
  &:hover {
    color: #667eea;
  }
}

.change-button-container {
  padding: 0 max(1vw, 0.5rem) max(3vh, 1.5rem);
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
  
  &:active {
    transform: scale(0.98);
  }
}

@media screen and (max-width: 21.875rem) {
  .modal-overlay {
    padding: 0.5rem;
  }
  
  .modal-container {
    max-width: 100%;
  }
  
  .modal-header {
    padding: 1rem;
  }
  
  .modal-description {
    padding: 0.75rem 1rem;
  }
  
  .password-fields {
    padding: 0 1rem 1rem;
  }
  
  .change-button-container {
    padding: 0 1rem 1rem;
  }
}

@media screen and (max-height: 43.75rem) {
  .modal-container {
    max-height: 95vh;
  }
}
</style> 