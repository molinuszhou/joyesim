<template>
  <view v-if="visible" class="payment-modal-mask">
    <view class="payment-modal-full">
      <!-- 头部 -->
      <view class="modal-header">
        <text class="modal-title">{{ t('payment.selectMethod') }}</text>
        <view class="modal-close-btn" @click="$emit('close')">
          <span class="close-icon iconfont icon-close"></span>
        </view>
      </view>
      
      <!-- 内容 -->
      <view class="modal-content">
        <text class="content-title">{{ t('payment.paymentMethods') }}</text>
        <text class="content-desc">{{ t('payment.pleaseSelect') }}</text>
        
        <!-- 付款选项 -->
        <view class="payment-options">
          <!-- 信用卡/借记卡 - 已注释 -->
          <!-- <view class="payment-option" @click="showSavedCards">
            <view class="option-left">
              <view class="paypal-icon iconfont icon-card"></view>
              <view class="option-info">
                <text class="option-title">{{ t('payment.creditDebitCard') }}</text>
                <text class="option-desc">{{ t('payment.cardTypes') }}</text>
              </view>
            </view>
            <view class="iconfont icon-arrowright"></view>
          </view> -->
          
          <!-- 新增信用卡 -->
          <view class="payment-option" @click="selectNewCreditCard">
            <view class="option-left">
              <view class="paypal-icon iconfont icon-card"></view>
              <view class="option-info">
                <text class="option-title">{{ t('payment.creditDebitCard') }}</text>
              </view>
            </view>
            <button class="select-btn">{{ t('payment.select') }}</button>
          </view>
          
          <!-- PayPal -->
          <!-- <view class="payment-option" @click="selectPayPal">
            <view class="option-left">
              <view class="paypal-icon iconfont icon-cc-paypal">
              </view>
              <view class="option-info">
                <text class="option-title">{{ t('payment.paypal') }}</text>
              </view>
            </view>
            <button class="select-btn">{{ t('payment.select') }}</button>
          </view> -->

          <!-- Apple Pay -->
          <!-- <view class="payment-option" @click="selectApplePay">
            <view class="option-left">
              <view class="applepay-icon">
                <image :src="ApplePayLogo" class="applepay-img" mode="aspectFit" />
              </view>
              <view class="option-info">
                <text class="option-title">{{ t('payment.applePay') }}</text>
              </view>
            </view>
            <button class="select-btn">{{ t('payment.select') }}</button>
          </view> -->
        </view>
      </view>
    </view>
    
    <!-- 已保存的银行卡弹框 -->
    <SavedCardsModal
      v-if="showSavedCardsModal"
      :visible="showSavedCardsModal"
      @close="showSavedCardsModal = false"
      @select-card="selectCard"
    />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { t } from '@/utils/i18n.js'
import SavedCardsModal from './SavedCardsModal.vue'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import ApplePayLogo from '@/static/img/Applepay.png'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'select-payment'])

const showSavedCardsModal = ref(false)

// 显示已保存的银行卡
function showSavedCards() {
  showSavedCardsModal.value = true
}

// 选择PayPal
function selectPayPal() {
  emit('select-payment', {
    type: 'paypal',
    name: 'PayPal',
    method: 'paypal'
  })
}

// 选择新增信用卡
function selectNewCreditCard() {
  emit('select-payment', {
    type: 'temp-payment',
    name: t('payment.creditDebitCard'),
    method: 'temp-payment'
  })
}

// 选择Apple Pay
function selectApplePay() {
  emit('select-payment', {
    type: 'applepay',
    name: t('payment.applePay'),
    method: 'applepay'
  })
}

// 选择银行卡
function selectCard(card) {
  if (card.type === 'temp-payment') {
    // 临时支付
    emit('select-payment', {
      type: 'temp-payment',
      name: t('savedCards.tempPayment'),
      method: 'temp-payment'
    })
  } else if (card.type === 'card-input') {
    // 支付时输入卡号
    emit('select-payment', {
      type: 'card-input',
      name: t('savedCards.payWithCardInput'),
      method: 'card-input'
    })
  } else {
    // 已保存的银行卡
    emit('select-payment', {
      ...card,
      type: card.card_brand,
      method: 'saved-card'
    })
  }
  showSavedCardsModal.value = false
}
</script>

<style scoped lang="scss">
.payment-modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.35);
  z-index: 999999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.payment-modal-full {
  width: 90vw;
  max-width: 500px;
  background: #fff;
  border-radius: 1rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 80vh;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 1.5rem;
  border-bottom: 1px solid #eee;
}

.modal-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #333;
}

.modal-close-btn {
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: background 0.2s;
}

.modal-close-btn:hover {
  background: #f5f5f5;
}

.close-icon {
  font-size: 1.5rem;
  color: #666;
  font-weight: 300;
}

.modal-content {
  padding: 1.5rem;
  flex: 1;
  overflow-y: auto;
}

.content-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 0.5rem;
}

.content-desc {
  font-size: 0.9rem;
  color: #666;
  display: block;
  margin-bottom: 0.5rem;
}

.payment-options {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.payment-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0.5rem;
  border: 1px solid #eee;
  border-radius: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.payment-option:hover {
  border-color: #007bff;
  background: #f8f9ff;
}

.option-left {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
}

.card-icon {
  width: 2.5rem;
  height: 1.5rem;
  background: linear-gradient(45deg, #007bff, #0056b3);
  border-radius: 0.3rem;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 0.2rem;
    left: 0.2rem;
    width: 0.8rem;
    height: 0.6rem;
    background: #fff;
    border-radius: 0.1rem;
  }
  
  &::after {
    content: '';
    position: absolute;
    top: 0.4rem;
    left: 1.2rem;
    width: 0.4rem;
    height: 0.4rem;
    background: #ffd700;
    border-radius: 50%;
  }
}

.paypal-icon {
  font-size: 2rem;
}

.paypal-text {
  font-size: 0.6rem;
  font-weight: 600;
  color: #fff;
}

.applepay-icon {
  width: 2.5rem;
  height: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.3rem;
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
}

.applepay-img {
  width: 100%;
  height: 100%;
}

.applepay-text {
  color: #fff;
  font-weight: 600;
}

.option-info {
  display: flex;
  flex-direction: column;
}

.option-title {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
  display: block;
}

.option-desc {
  font-size: 0.8rem;
  color: #666;
  display: block;
  margin-top: 0.2rem;
}

.option-arrow {
  width: 0.8rem;
  height: 0.8rem;
  border-right: 2px solid #999;
  border-top: 2px solid #999;
}

.select-btn {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 0.5rem;
  padding: 0 1.5rem;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
  margin-left: auto;
}

.select-btn:hover {
  background: #0056b3;
}

@media (max-width: 600px) {
  .payment-modal-full {
    width: 95vw;
    max-height: 90vh;
  }
}
</style> 