<template>
  <view class="account-container">
    <!-- 顶部导航栏 -->
    <view class="top-nav-bar">
      <view class="back-button" @click="goBack">
        <text class="back-arrow">‹</text>
      </view>
      <text class="page-title">{{ t('profile.accountInfo') }}</text>
      <view class="nav-spacer"></view>
    </view>

    <!-- 面包屑导航 -->
    <view class="breadcrumb">
      <text class="breadcrumb-item" @click="goBack">{{ t('profile.title') }}</text>
      <text class="breadcrumb-arrow">></text>
      <text class="breadcrumb-item active">{{ t('profile.accountInfo') }}</text>
    </view>

    <!-- 表单内容 -->
    <view class="form-content">
      <!-- 名字字段 -->
      <view class="form-group">
        <text class="form-label">{{ t('profile.firstName') }}</text>
        <input 
          class="form-input" 
          v-model="formData.firstName" 
          :placeholder="t('profile.firstNamePlaceholder')"
        />
      </view>

      <!-- 姓氏字段 -->
      <view class="form-group">
        <text class="form-label">{{ t('profile.lastName') }}</text>
        <input 
          class="form-input" 
          v-model="formData.lastName" 
          :placeholder="t('profile.lastNamePlaceholder')"
        />
      </view>

      <!-- 邮箱字段 -->
      <view class="form-group">
        <text class="form-label">{{ t('profile.email') }}</text>
        <view class="email-field">
          <input 
            class="form-input email-input" 
            v-model="formData.email" 
            :disabled="!isEditingEmail"
            :placeholder="t('profile.emailPlaceholder')"
          />
          <view class="field-icon">
            <span class="iconfont icon-lock"></span>
          </view>
        </view>
        <view class="edit-button" @click="handleEmailEdit">
          <text class="edit-text">{{ isEditingEmail ? t('common.cancel') : t('common.edit') }}</text>
        </view>
      </view>

      <!-- 密码字段 -->
      <view class="form-group">
        <text class="form-label">{{ t('profile.currentPassword') }}</text>
        <view class="password-field">
          <input 
            class="form-input password-input" 
            :type="showPassword ? 'text' : 'password'" 
            v-model="formData.password" 
            :disabled="!isEditingPassword"
            :placeholder="t('profile.passwordPlaceholder')"
          />
          <view class="field-icon">
            <span class="iconfont icon-lock"></span>
          </view>
          <view class="password-toggle" @click="togglePassword">
            <span class="iconfont" :class="showPassword ? 'icon-view' : 'icon-hide'"></span>
          </view>
        </view>
        <view class="edit-button" @click="handlePasswordEdit">
          <text class="edit-text">{{ isEditingPassword ? t('common.cancel') : t('common.edit') }}</text>
        </view>
      </view>

      <!-- 促销邮件开关 -->
      <view class="toggle-group">
        <view class="toggle-switch" @click="togglePromotionalEmail">
          <view class="toggle-track" :class="{ active: formData.promotionalEmail }">
            <view class="toggle-thumb" :class="{ active: formData.promotionalEmail }"></view>
          </view>
        </view>
        <text class="toggle-text">{{ t('accountInfo.promotionalEmail') }}</text>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="save-button-container">
      <button class="save-button" @click="handleSave">{{ t('profile.saveChanges') }}</button>
    </view>

    <!-- 密码修改弹窗 -->
    <ChangePasswordModal 
      :visible="showPasswordModal"
      @close="showPasswordModal = false"
    />
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t } from '@/utils/i18n.js'
import ChangePasswordModal from './change-password-modal.vue'
import "@/static/fonts/iconfont.css"

// 表单数据
const formData = reactive({
  firstName: 'meng',
  lastName: 'wang',
  email: '1932701733@qq.com',
  password: '******',
  promotionalEmail: true
})

// 编辑状态
const isEditingEmail = ref(false)
const isEditingPassword = ref(false)
const showPassword = ref(false)
const showPasswordModal = ref(false)

// 处理邮箱编辑
const handleEmailEdit = () => {
  if (!isEditingEmail.value) {
    // 开始编辑邮箱时跳转到验证码页面
    uni.navigateTo({ url: '/pages/profile/verification' })
  } else {
    // 取消编辑时恢复原值
    isEditingEmail.value = false
    formData.email = '1932701733@qq.com'
  }
}

// 处理密码编辑
const handlePasswordEdit = () => {
  if (!isEditingPassword.value) {
    // 开始编辑密码时显示密码修改弹窗
    showPasswordModal.value = true
  } else {
    // 取消编辑时恢复原值
    isEditingPassword.value = false
    formData.password = '******'
  }
}

// 切换密码显示
const togglePassword = () => {
  showPassword.value = !showPassword.value
}

// 切换促销邮件
const togglePromotionalEmail = () => {
  formData.promotionalEmail = !formData.promotionalEmail
}

// 保存更改
const handleSave = () => {
  uni.showToast({
    title: t('profile.saveSuccess'),
    icon: 'success'
  })
  
  // 重置编辑状态
  isEditingEmail.value = false
  isEditingPassword.value = false
  showPassword.value = false
}

// 返回上一页
const goBack = () => {
  uni.navigateBack()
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
.account-container {
  min-height: 100vh;
  background: white;
  padding: 0;
}

.top-nav-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  background: white;
  border-bottom: 0.0625rem solid #f0f0f0;
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-button {
  width: max(8vw, 2.5rem);
  height: max(8vw, 2.5rem);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.95);
  }
}

.back-arrow {
  font-size: 1.5rem;
  color: #1a1a1a;
  font-weight: 600;
}

.page-title {
  font-size: 1.125rem;
  color: #1a1a1a;
  font-weight: 600;
  text-align: center;
  flex: 1;
}

.nav-spacer {
  width: max(8vw, 2.5rem);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: max(2vh, 1rem) max(4vw, 1.5rem);
  padding: max(1vh, 0.5rem) 0;
}

.breadcrumb-item {
  font-size: 0.875rem;
  color: #666;
  cursor: pointer;
  
  &.active {
    color: #1a1a1a;
    font-weight: 500;
  }
}

.breadcrumb-arrow {
  font-size: 0.875rem;
  color: #999;
}

.form-content {
  background: white;
  border-radius: 1rem;
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem);
  margin: 0 max(4vw, 1.5rem) max(3vh, 1.5rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
}

.form-group {
  margin-bottom: max(3vh, 1.5rem);
  position: relative;
}

.form-label {
  display: block;
  font-size: 0.875rem;
  color: #1a1a1a;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-input {
  width: 100%;
  padding: max(2vh, 0.75rem) max(3vw, 1rem);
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
  
  &:disabled {
    background: #f8f9fa;
    color: #666;
  }
}

.email-field, .password-field {
  position: relative;
  display: flex;
  align-items: center;
}

.email-input, .password-input {
  padding-right: 2.5rem;
}

.field-icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-size: 1rem;
}

.password-toggle {
  position: absolute;
  right: 2.5rem;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-size: 1rem;
  cursor: pointer;
  padding: 0.25rem;
}

.edit-button {
  margin-top: 0.5rem;
  align-self: flex-end;
}

.edit-text {
  font-size: 0.75rem;
  color: #666;
  padding: 0.25rem 0.75rem;
  border: 0.0625rem solid #ddd;
  border-radius: 0.25rem;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    border-color: #667eea;
    color: #667eea;
  }
}

.toggle-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: max(2vh, 1rem);
}

.toggle-switch {
  cursor: pointer;
}

.toggle-track {
  width: 3rem;
  height: 1.5rem;
  background: #e0e0e0;
  border-radius: 1rem;
  position: relative;
  transition: all 0.3s ease;
  
  &.active {
    background: #4CAF50;
  }
}

.toggle-thumb {
  width: 1.25rem;
  height: 1.25rem;
  background: white;
  border-radius: 50%;
  position: absolute;
  top: 0.125rem;
  left: 0.125rem;
  transition: all 0.3s ease;
  
  &.active {
    left: 1.625rem;
  }
}

.toggle-text {
  font-size: 0.875rem;
  color: #1a1a1a;
  flex: 1;
}

.save-button-container {
  padding: 0 max(4vw, 1.5rem) max(3vh, 1.5rem);
}

.save-button {
  width: 100%;
  padding: max(2.5vh, 1rem) max(4vw, 1.5rem);
  background: #1a1a1a;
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
  .top-nav-bar {
    padding: 0.75rem 1rem;
  }
  
  .breadcrumb {
    margin: 0.75rem 1rem;
  }
  
  .form-content {
    margin: 0 1rem 1rem;
    padding: 1rem;
  }
  
  .form-input {
    padding: 0.5rem 0.75rem;
  }
  
  .save-button-container {
    padding: 0 1rem 1rem;
  }
}

@media screen and (max-height: 43.75rem) {
  .form-content {
    padding: 1rem 1.5rem;
  }
}
</style> 