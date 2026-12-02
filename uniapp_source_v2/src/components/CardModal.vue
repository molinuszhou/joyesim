<template>
  <view v-if="visible" class="modal-overlay" :class="{ 'loading': loading }" @click="handleOverlayClick">
    <view class="modal-container" @click.stop>
      <!-- 弹框头部 -->
      <view class="modal-header">
        <text class="modal-title">{{ isEdit ? t('card.editSavedCard') : t('card.addNewCard') }}</text>
        <view class="close-button" @click="handleClose">
          <text class="close-icon iconfont icon-close"></text>
        </view>
      </view>

      <!-- 弹框内容 -->
      <view class="modal-content">
        <!-- 卡片名称 -->
        <view class="form-group">
          <text class="form-label">{{ t('card.cardName') }}</text>
          <input 
            type="text" 
            class="form-input" 
            :placeholder="t('card.cardName')" 
            v-model="formData.cardName"
          />
        </view>

        <!-- 支付方式图标 -->
        <view class="payment-methods">
          <image src="/static/img/visa.svg" class="payment-icon" />
          <image src="/static/img/card3.svg" class="payment-icon" />
          <image src="/static/img/amex.svg" class="payment-icon" />
          <image src="/static/img/UnionPay.svg" class="payment-icon" />
          <image src="/static/img/jcb.svg" class="payment-icon" />
          <image src="/static/img/discover.svg" class="payment-icon" />
        </view>

        <!-- 卡号 -->
        <view class="form-group">
          <text class="form-label">{{ t('card.cardNumber') }}</text>
          <input 
            type="text" 
            class="form-input" 
            :placeholder="t('card.cardNumber')" 
            v-model="formData.cardNumber"
            maxlength="19"
            @input="formatCardNumber"
          />
        </view>

        <!-- 持卡人姓名 -->
        <view class="form-group">
          <text class="form-label">{{ t('card.cardholderName') }}</text>
          <input 
            type="text" 
            class="form-input" 
            :placeholder="t('card.cardholderName')" 
            v-model="formData.cardholderName"
          />
        </view>

        <!-- 到期日期和CVV -->
        <view class="form-row">
          <view class="form-group flex-1">
            <text class="form-label">{{ t('card.expiryDate') }}</text>
            <input 
              type="text" 
              class="form-input" 
              :placeholder="t('card.expiryDate')" 
              v-model="formData.expiryDate"
              maxlength="5"
              @input="formatExpiryDate"
            />
          </view>
          <view class="form-group flex-1">
            <text class="form-label">CVV</text>
            <input 
              type="text" 
              class="form-input" 
              placeholder="CVV" 
              v-model="formData.cvv"
              maxlength="4"
            />
          </view>
        </view>

        <!-- 安全信息 -->
        <view class="security-section">
          <text class="security-title">{{ t('card.securityDetails') }}</text>
          <text class="security-text">
            {{ t('card.securityDescription') }}
            <!-- <text class="learn-more">{{ t('card.learnMore') }}</text> -->
          </text>
          <view class="stripe-powered">
            <text class="stripe-text">{{ t('card.poweredByStripe') }}</text>
          </view>
        </view>
      </view>

      <!-- 弹框底部按钮 -->
      <view class="modal-footer">
        <button 
          class="submit-button" 
          @click="handleSubmit"
          :disabled="!isFormValid || loading"
        >
          <text v-if="!loading">{{ isEdit ? t('card.saveChanges') : t('card.add') }}</text>
          <text v-else>{{ t('card.processing') }}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { t } from '@/utils/i18n.js'
import { addBankCard } from '@/api/payment.js'
import { getUserInfo } from '@/api/auth.js'
import "@/static/fonts/iconfont.css"

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  isEdit: {
    type: Boolean,
    default: false
  },
  cardData: {
    type: Object,
    default: () => ({})
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'submit'])

// 加载状态
const loading = ref(false)

// 表单数据
const formData = reactive({
  cardName: '',
  cardNumber: '',
  cardholderName: '',
  expiryDate: '',
  cvv: ''
})

// 监听卡片数据变化，用于编辑模式
watch(() => props.cardData, (newData) => {
  if (props.isEdit && newData) {
    formData.cardName = newData.bankName || ''
    // 格式化卡号显示（添加空格）
    const cardNumber = newData.cardNumber || ''
    formData.cardNumber = cardNumber.replace(/(\d{4})/g, '$1 ').trim()
    formData.cardholderName = newData.cardholderName || ''
    formData.expiryDate = newData.expiryDate || ''
    formData.cvv = newData.cvv || '***' // 编辑时CVV显示为***
  } else {
    // 新增模式，清空表单
    Object.keys(formData).forEach(key => {
      formData[key] = ''
    })
  }
}, { immediate: true })


// 表单验证
const isFormValid = computed(() => {
  return formData.cardName && 
         formData.cardNumber && 
         formData.cardholderName && 
         formData.expiryDate && 
         (formData.cvv || props.isEdit) // 编辑模式下CVV可以为空（显示为***）
})

// 验证表单字段
const validateForm = () => {
  const errors = []
  
  if (!formData.cardName.trim()) {
    errors.push(t('card.cardNameRequired') || '请输入银行卡名称')
  }
  
  if (!formData.cardNumber.trim()) {
    errors.push(t('card.cardNumberRequired') || '请输入银行卡号')
  } else {
    // 验证卡号格式（移除空格后检查）
    const cleanCardNumber = formData.cardNumber.replace(/\s/g, '')
    if (!/^\d{13,19}$/.test(cleanCardNumber)) {
      errors.push(t('card.cardNumberInvalid') || '请输入有效的银行卡号')
    }
  }
  
  if (!formData.cardholderName.trim()) {
    errors.push(t('card.cardholderNameRequired') || '请输入持卡人姓名')
  }
  
  if (!formData.expiryDate.trim()) {
    errors.push(t('card.expiryDateRequired') || '请输入有效期')
  } else {
    // 验证有效期格式
    if (!/^\d{2}\/\d{2}$/.test(formData.expiryDate)) {
      errors.push(t('card.expiryDateInvalid') || '请输入正确的有效期格式（MM/YY）')
    }
  }
  
  if (!props.isEdit && !formData.cvv.trim()) {
    errors.push(t('card.cvvRequired') || '请输入CVV')
  } else if (!props.isEdit && !/^\d{3,4}$/.test(formData.cvv)) {
    errors.push(t('card.cvvInvalid') || '请输入有效的CVV')
  }
  
  return errors
}

// 格式化卡号（添加空格）
const formatCardNumber = (e) => {
  let target = e.detail;
  let value = target.value.replace(/\s/g, '')
  value = value.replace(/(\d{4})/g, '$1 ').trim()
  formData.cardNumber = value
}

// 格式化到期日期（MM/YY格式）
const formatExpiryDate = (e) => {
  let target = e.detail;
  let value = target.value.replace(/\D/g, '')
  if (value.length >= 2) {
    value = value.substring(0, 2) + '/' + value.substring(2, 4)
  }
  formData.expiryDate = value
}

// 关闭弹框
const handleClose = () => {
  emit('close')
}

// 点击遮罩层关闭
const handleOverlayClick = () => {
  handleClose()
}

// 提交表单
const handleSubmit = async () => {
  try {
    // 进行详细的表单验证
    const validationErrors = validateForm()
    if (validationErrors.length > 0) {
      uni.showModal({
        title: t('card.validationError') || '表单验证失败',
        content: validationErrors.join('\n'),
        showCancel: false,
        confirmText: t('common.confirm') || '确定'
      })
      return
    }

    // 验证到期日期是否过期
    const [month, year] = formData.expiryDate.split('/')
    const currentDate = new Date()
    const currentYear = currentDate.getFullYear() % 100
    const currentMonth = currentDate.getMonth() + 1
    
    if (parseInt(year) < currentYear || 
        (parseInt(year) === currentYear && parseInt(month) < currentMonth)) {
      uni.showModal({
        title: t('card.cardExpired') || '银行卡已过期',
        content: t('card.pleaseEnterValidExpiryDate') || '请输入有效的有效期',
        showCancel: false,
        confirmText: t('common.confirm') || '确定'
      })
      return
    }

    // 如果是新增模式，调用API添加银行卡
    if (!props.isEdit) {
      loading.value = true
      
      try {
        // 从缓存中获取用户ID
        const userInfo = getUserInfo()
        if (!userInfo || !userInfo.id) {
          uni.showToast({
            title: t('card.userNotFound') || '用户信息获取失败，请重新登录',
            icon: 'none'
          })
          return
        }
        
        const response = await addBankCard(userInfo.id, {
          cardName: formData.cardName,
          cardNumber: formData.cardNumber.replace(/\s/g, ''),
          cardholderName: formData.cardholderName,
          expiryDate: formData.expiryDate,
          cvv: formData.cvv
        })
        
        if (response && response.success !== false) {
          uni.showToast({
            title: t('card.addSuccess') || '银行卡添加成功',
            icon: 'success'
          })
          
          // 触发提交事件，传递API返回的数据
          emit('submit', {
            ...response.data,
            // type: getCardType(cardNumber),
            name: formData.cardName,
            expiry: formData.expiryDate
          })
        } else {
          uni.showToast({
            title: response?.message || t('card.addFailed') || '银行卡添加失败',
            icon: 'none'
          })
        }
      } catch (error) {
        console.error('添加银行卡失败:', error)
        uni.showToast({
          title: t('card.addFailed') || '银行卡添加失败',
          icon: 'none'
        })
      } finally {
        loading.value = false
      }
    } else {
      // 编辑模式，直接触发提交事件
      emit('submit', {
        ...formData,
        cardNumber: formData.cardNumber.replace(/\s/g, '')
      })
    }
  } catch (error) {
    console.error('表单提交错误:', error)
    uni.showToast({
      title: t('card.submitFailed'),
      icon: 'none'
    })
    loading.value = false
  }
}


// 根据卡号判断银行卡类型
const getCardType = (cardNumber) => {
  if (cardNumber.startsWith('4')) {
    return 'visa'
  } else if (cardNumber.startsWith('5')) {
    return 'mastercard'
  } else if (cardNumber.startsWith('62')) {
    return 'unionpay'
  } else if (cardNumber.startsWith('34') || cardNumber.startsWith('37')) {
    return 'amex'
  } else if (cardNumber.startsWith('35')) {
    return 'jcb'
  }
  return 'visa' // 默认类型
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
  z-index: 1000;
  // 使用更大的内边距确保不被遮挡
  padding: max(1vh, 0.5rem);
  // 背景模糊
  backdrop-filter: blur(4px);
  // iOS WebKit优化
  -webkit-backdrop-filter: blur(4px);
  
  &.loading {
    &::after {
      content: '';
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.3);
      z-index: 1001;
      pointer-events: none;
    }
    
    &::before {
      content: '';
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: max(4vw, 2rem);
      height: max(4vw, 2rem);
      border: 0.25rem solid rgba(255, 255, 255, 0.3);
      border-top: 0.25rem solid white;
      border-radius: 50%;
      z-index: 1002;
      animation: spin 0.8s linear infinite;
      box-shadow: 0 0 1rem rgba(255, 255, 255, 0.4);
    }
  }
}

.modal-container {
  background: white;
  border-radius: max(1vh, 0.5rem);
  width: 100%;
  max-width: max(90vw, 24rem);
  // 使用更简单的高度计算，确保有足够空间
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 max(2vh, 1rem) max(4vh, 2rem) rgba(0, 0, 0, 0.3);
  // iOS触摸优化
  -webkit-overflow-scrolling: touch;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  border-bottom: 0.0625rem solid #f0f0f0;
}

.modal-title {
  font-size: max(4vw, 1.125rem);
  font-weight: 600;
  color: #1a1a1a;
}

.close-button {
  width: max(8vw, 2rem);
  height: max(8vw, 2rem);
  border-radius: 50%;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  
  &:hover {
    background: #e0e0e0;
  }
  
  &:active {
    background: #d0d0d0;
    transform: scale(0.95);
  }
}

.close-icon {
  font-size: max(5vw, 1.25rem);
  color: #666;
  font-weight: 300;
}

.modal-content {
  flex: 1;
  padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  overflow-y: auto;
}

.form-group {
  margin-bottom: max(1vh, 0.5rem);
}

.form-row {
  display: flex;
  gap: max(2vw, 1rem);
}

.flex-1 {
  flex: 1;
}

.form-label {
  display: block;
  font-size: max(3.5vw, 0.875rem);
  font-weight: 500;
  color: #1a1a1a;
  margin-bottom: max(1vh, 0.5rem);
}

.form-input {
  padding: max(1vh, 0.5rem) max(3vw, 1rem);
  border: 0.0625rem solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
  font-size: max(3.5vw, 0.875rem);
  color: #1a1a1a;
  background: white;
  transition: all 0.3s ease;
  -webkit-appearance: none;
  -webkit-tap-highlight-color: transparent;
  
  &:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 max(0.5vh, 0.125rem) rgba(102, 126, 234, 0.2);
  }
  
  &::placeholder {
    color: #999;
  }
  
  &:disabled {
    background: #f5f5f5;
    color: #999;
  }
}

.payment-methods {
  display: flex;
  margin-bottom: max(1vh, 0.5rem);
  justify-content: center;
}

.payment-icon {
  width: max(12vw, 3rem);
  height: max(6vw, 1.5rem);
  object-fit: contain;
  // iOS图标显示优化
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  // 确保SVG图标在iOS上正确渲染
  image-rendering: -webkit-optimize-contrast;
}

.security-section {
  margin-top: max(1vh, 0.5rem);
  padding: max(1vh, 0.5rem);
  background: #f8f9fa;
  border-radius: max(1vh, 0.5rem);
}

.security-title {
  display: block;
  font-size: max(3.5vw, 0.875rem);
  font-weight: 600;
  color: #1a1a1a;
}

.security-text {
  display: block;
  font-size: max(3vw, 0.75rem);
  color: #666;
  line-height: 1.5;
  margin-bottom: max(2vh, 1rem);
}

.learn-more {
  color: #667eea;
  cursor: pointer;
  
  &:hover {
    text-decoration: underline;
  }
}

.stripe-powered {
  display: flex;
  justify-content: center;
}

.stripe-text {
  font-size: max(2.5vw, 0.625rem);
  color: #667eea;
  padding: max(0.25vh, 0.125rem) max(3vw, 1rem);
  border: 0.0625rem solid #667eea;
  border-radius: max(0.5vh, 0.25rem);
  background: white;
}

.modal-footer {
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  border-top: 0.0625rem solid #f0f0f0;
}

.submit-button {
  width: 100%;
  padding: 0 max(4vw, 1.5rem);
  background: linear-gradient(135deg, #667eea8a, #764ba2);
  color: white;
  border: none;
  border-radius: max(1vh, 0.5rem);
  font-size: max(3.5vw, 0.875rem);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  
  &:hover:not(:disabled) {
    transform: translateY(-0.125rem);
    box-shadow: 0 max(1vh, 0.5rem) max(2vh, 1rem) rgba(102, 126, 234, 0.3);
  }
  
  &:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 max(0.5vh, 0.25rem) max(1vh, 0.5rem) rgba(102, 126, 234, 0.3);
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  
}

@keyframes spin {
  0% { transform: translate(-50%, -50%) rotate(0deg); }
  100% { transform: translate(-50%, -50%) rotate(360deg); }
}


// 响应式设计
@media screen and (max-width: 21.875rem) {
  .modal-container {
    max-width: 95vw;
    max-height: 95vh;
  }
  
  .modal-content {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
  
  .form-input {
    padding: max(1.5vh, 0.5rem) max(2vw, 0.75rem);
    font-size: max(4vw, 0.875rem);
  }
  
  .payment-icon {
    width: max(10vw, 2.5rem);
    height: max(5vw, 1.25rem);
  }
}

@media screen and (max-height: 43.75rem) {
  .modal-container {
    max-height: 95vh;
  }
  
  .modal-content {
    padding: max(1vh, 0.5rem) max(3vw, 1rem);
  }
  
  .form-group {
    margin-bottom: max(1vh, 0.5rem);
  }
  
  .security-section {
    margin-top: max(3vh, 1.5rem);
    padding: max(2vh, 1rem);
  }
}

/* 移动端设备特殊处理 */
@media screen and (max-width: 768px) {
  .modal-overlay {
    align-items: center;
    justify-content: center;
    padding: max(1vh, 0.5rem);
  }
  
  .modal-container {
    margin: 0;
    max-width: calc(100vw - 2rem);
    max-height: calc(100vh - 2rem);
    transform: translateY(0);
  }
}

/* iOS特定优化 */
@supports (-webkit-touch-callout: none) {
  .modal-overlay {
    // iOS使用更大的内边距确保不被遮挡
    padding: max(2vh, 1rem);
  }
  
  .modal-container {
    // iOS弹框高度优化
    max-height: 80vh;
  }
  
  .payment-icon {
    // iOS图标渲染优化
    -webkit-transform: translate3d(0, 0, 0);
    transform: translate3d(0, 0, 0);
  }
}
</style> 