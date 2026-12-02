<template>
  <view v-if="visible" class="saved-cards-modal-mask">
    <view class="saved-cards-modal-full">
      <!-- 头部 -->
      <view class="modal-header">
        <view class="header-left">
          <view class="back-arrow iconfont icon-arrowleft" @click="$emit('close')"></view>
          <text class="modal-title">{{ t('payment.creditDebitCard') }}</text>
        </view>
        <view class="modal-close-btn" @click="$emit('close')">
          <span class="close-icon iconfont icon-close"></span>
        </view>
      </view>
      
      <!-- 内容 -->
      <view class="modal-content">
        <!-- Loading状态 -->
        <view v-if="loading" class="loading-container">
          <view class="loading-icon iconfont icon-loading">
          </view>
          <text class="loading-text">{{ t('common.loading') || '加载中...' }}</text>
        </view>
        
        <!-- 已保存的银行卡 -->
        <view v-else class="saved-cards-section">
          <text class="section-title">{{ t('savedCards.savedCards') }}</text>
          <text class="section-desc">{{ t('savedCards.selectCardDescription') }}</text>
          
          <!-- 银行卡滑动容器 -->
          <view class="cards-swiper-container">
            <view class="cards-swiper-wrapper"
              @touchstart="onTouchStart"
              @touchmove="onTouchMove"
              @touchend="onTouchEnd"
            >
              <view class="cards-swiper-inner">
                <view 
                  v-if="savedCards.length && savedCards[currentCardIndex]"
                  :key="savedCards[currentCardIndex].id"
                  class="saved-card-item"
                  @click="selectSavedCard(savedCards[currentCardIndex])"
                >
                  <view class="card-left">
                    <view class="card-logo">
                      <image 
                        :src="getCardLogoSrc(savedCards[currentCardIndex].card_brand)" 
                        class="card-logo-img"
                        mode="aspectFit"
                      />
                    </view>
                    <view class="card-info">
                      <text class="card-name">{{ savedCards[currentCardIndex].name }}</text>
                      <text class="card-expiry">{{ t('savedCards.expiryDate') }} {{ savedCards[currentCardIndex].expiry }}</text>
                    </view>
                  </view>
                  <button class="select-card-btn">{{ t('savedCards.select') }}</button>
                </view>
                
                <!-- 暂无银行卡提示 -->
                <view v-else class="no-cards-state">
                  <image 
                    src="/static/img/no_credit.png" 
                    class="no-cards-image"
                    mode="aspectFit"
                  />
                  <text class="main-message">{{ t('savedCards.noCardsMessage') }}</text>
                </view>
              </view>
            </view>
            
            <!-- 指示器 -->
            <view v-if="savedCards.length > 1" class="cards-indicator">
              <view 
                v-for="(card, index) in savedCards" 
                :key="card.id"
                class="indicator-dot"
                :class="{ active: currentCardIndex === index }"
                @click="setCurrentCard(index)"
              ></view>
            </view>
          </view>
        </view>
        
        <!-- 临时支付选项 -->
        <view class="temp-payment-section">
          <view class="temp-payment-option" @click="selectTempPayment">
            <view class="option-left">
              <view class="option-header">
                <span class="temp-payment-icon iconfont icon-card"></span>
                <text class="option-title">{{ t('savedCards.tempPayment') }}</text>
              </view>
              <text class="option-desc">{{ t('savedCards.tempPaymentDesc') }}</text>
            </view>
            <view class="option-arrow iconfont icon-arrowright"></view>
          </view>
        </view>
        
        <!-- 分隔线 -->
        <view class="divider">
          <text class="divider-text">{{ t('savedCards.orAddCard') }}</text>
        </view>
        
        <!-- 添加新卡 -->
        <view class="add-card-section">
          <view class="add-card-item" @click="addNewCard">
            <view class="card-left">
              <view class="iconfont icon-tianjia">
                <!-- <span class="plus-icon">+</span> -->
              </view>
              <view class="card-info">
                <text class="card-name">{{ t('payment.creditDebitCard') }}</text>
                <text class="card-desc">{{ t('payment.cardTypes') }}</text>
              </view>
            </view>
            <view class="option-arrow iconfont icon-arrowright"></view>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 添加新卡弹框 -->
    <CardModal
      v-if="showCardModal"
      :visible="showCardModal"
      :is-edit="false"
      @close="showCardModal = false"
      @submit="handleAddCard"
    />
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { t } from '@/utils/i18n.js'
import { getBankCards } from '@/api/payment.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import CardModal from './CardModal.vue'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'select-card'])

// 响应式数据
const showCardModal = ref(false)
const currentCardIndex = ref(0)
const translateX = ref(0)
const loading = ref(false)
let startX = 0
let deltaX = 0

// 已保存的银行卡数据
const savedCards = ref([])

// 初始化函数
onMounted(async () => {
  await loadSavedCards()
})

// 加载已保存的银行卡
const loadSavedCards = async () => {
  try {
    loading.value = true
    const response = await getBankCards()
    loading.value = false
    if (response && response.success !== false && response.data) {
      // 将API返回的数据转换为组件需要的格式
      savedCards.value = response.data.map(card => ({
        ...card,
        name: card.card_name,
        expiry: `${card.expiry_month}/${card.expiry_year}`,
        isDefault: card.is_default
      }))
      // 确保第一张卡片正确显示
      if (savedCards.value.length > 0) {
        setCurrentCard(0)
      }
    } else {
      console.error('获取银行卡列表失败:', response?.message)
      // 如果API调用失败，使用默认数据
      savedCards.value = []
    }
  } catch (error) {
    console.error('加载银行卡失败:', error)
    // 如果API调用失败，使用默认数据
    savedCards.value = []
    loading.value = false
  }
}

// 选择已保存的银行卡
function selectSavedCard(card) {
  emit('select-card', card)
}

// 选择支付时输入卡号
function selectPayWithCardInput() {
  emit('select-card', { type: 'card-input' })
}

// 选择临时支付
function selectTempPayment() {
  emit('select-card', { type: 'temp-payment' })
}

// 添加新卡
function addNewCard() {
  showCardModal.value = true
}

// 获取银行卡logo路径
function getCardLogoSrc(type) {
  const logoMap = {
    'UnionPay': '/static/img/UnionPay.svg',
    'Visa': '/static/img/visa.svg',
    'Mastercard': '/static/img/card3.svg',
    'American Express': '/static/img/amex.svg',
    'JCB': '/static/img/jcb.svg',
    'Discover': '/static/img/discover.svg'
  }
  return logoMap[type] || '/static/img/visa.svg' // 默认返回visa
}

// 处理添加新卡
async function handleAddCard(cardData) {
  try {
    // 重新加载银行卡列表以获取最新数据
    await loadSavedCards()
    
    // 关闭弹框
    showCardModal.value = false
    
    // 滚动到最后一张卡片（新添加的）
    if (savedCards.value.length > 0) {
      setTimeout(() => {
        setCurrentCard(savedCards.value.length - 1)
      }, 100)
    }
  } catch (error) {
    console.error('处理添加新卡失败:', error)
    showCardModal.value = false
  }
}

// 设置当前卡片
function setCurrentCard(index) {
  currentCardIndex.value = index
}

// 触摸事件处理
function onTouchStart(e) {
  if (!savedCards.value || savedCards.value.length <= 1) return
  
  // 记录触摸开始位置
  startX = e.touches[0].clientX
  deltaX = 0
  
  // 防止触摸事件冒泡
  e.stopPropagation()
}

function onTouchMove(e) {
  if (!savedCards.value || savedCards.value.length <= 1) return
  
  // 阻止默认行为，防止页面滚动干扰
  e.preventDefault()
  
  deltaX = e.touches[0].clientX - startX
}

function onTouchEnd(e) {
  if (!savedCards.value || savedCards.value.length <= 1) {
    startX = 0
    deltaX = 0
    return
  }
  
  // 降低触摸阈值，提高在iPhone上的响应性
  if (Math.abs(deltaX) > 30) {
    if (deltaX < 0) {
      // 向左滑动，显示下一张卡片
      const nextIndex = (currentCardIndex.value + 1) % savedCards.value.length
      setCurrentCard(nextIndex)
    } else {
      // 向右滑动，显示上一张卡片
      const prevIndex = (currentCardIndex.value - 1 + savedCards.value.length) % savedCards.value.length
      setCurrentCard(prevIndex)
    }
  }
  
  // 防止触摸事件冒泡
  e.stopPropagation()
  startX = 0
  deltaX = 0
}
</script>

<style scoped lang="scss">
.saved-cards-modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.35);
  z-index: 10001;
  display: flex;
  align-items: center;
  justify-content: center;
}

.saved-cards-modal-full {
  width: 100vw;
  height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
  max-width: 600px;
  margin: 0 auto;
  padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  padding-top: max(env(safe-area-inset-top), 1rem);
  border-bottom: 1px solid #eee;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.back-arrow {
  // width: 1rem;
  // height: 1rem;
  // border-left: 2px solid #333;
  // border-bottom: 2px solid #333;
  // transform: rotate(45deg);
  // cursor: pointer;
  font-size: 1.5rem;
}

.modal-title {
  font-size: 1.1rem;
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
  font-weight: 300;
}

.modal-content {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

.saved-cards-section {
  margin-bottom: 2rem;
}

.section-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 0.5rem;
}

.section-desc {
  font-size: 0.9rem;
  color: #666;
  display: block;
  margin-bottom: 1rem;
  line-height: 1.4;
}

// 银行卡滑动容器
.cards-swiper-container {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 1rem;
}

.cards-swiper-wrapper {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 8rem;
  position: relative;
  touch-action: pan-x;
  -webkit-overflow-scrolling: touch;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}

.cards-swiper-inner {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.saved-card-item {
  width: 100%;
  max-width: 320px;
  margin: 0 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0.5rem;
  border: 1px solid #eee;
  border-radius: 0.8rem;
  cursor: pointer;
  transition: all 0.3s;
  background: #fff;
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.saved-card-item:hover {
  border-color: #007bff;
  background: #f8f9ff;
  box-shadow: 0 0.25rem 0.5rem rgba(0, 123, 255, 0.15);
  transform: translateY(-0.125rem);
}

// 指示器
.cards-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 1rem;
  gap: 0.5rem;
}

.indicator-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: #ddd;
  cursor: pointer;
  transition: background 0.2s;
}

.indicator-dot.active {
  background: #444;
}

// 移除动画效果，使用无transition的直接切换

// 临时支付选项样式
.temp-payment-section {
  margin: 1.5rem 0;
}

.temp-payment-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border: 1px solid #eee;
  border-radius: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.temp-payment-option:hover {
  border-color: #764ba2;
}

.option-left {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.option-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.temp-payment-icon {
  font-size: 1.2rem;
  // color: #764ba2;
}

.option-title {
  font-size: 0.95rem;
  // color: #764ba2;
  font-weight: 500;
}

.option-desc {
  font-size: 0.8rem;
  color: #666;
  line-height: 1.3;
}

// 暂无银行卡状态样式
.no-cards-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.no-cards-image {
  width: max(20vw, 10rem);
  height: max(20vw, 10rem);
  margin-bottom: 1rem;
  // opacity: 0.6;
}

.main-message {
  font-size: 1rem;
  color: #333;
  font-weight: 600;
  line-height: 1.4;
}

// 支付时输入卡号选项样式
.pay-with-card-input-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1.5rem;
  padding: 1rem;
  border: 1px solid #e3f2fd;
  border-radius: 0.8rem;
  background: #f8f9ff;
  cursor: pointer;
  transition: all 0.2s;
}

.pay-with-card-input-option:hover {
  border-color: #90caf9;
  background: #e3f2fd;
  transform: translateY(-0.125rem);
}

.option-left {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.option-text {
  font-size: 0.95rem;
  color: #1976d2;
  font-weight: 500;
  text-decoration: underline;
  text-decoration-color: #90caf9;
  text-underline-offset: 0.2rem;
}

.option-desc {
  font-size: 0.8rem;
  color: #666;
  line-height: 1.3;
}

.option-info-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  color: #90caf9;
  font-size: 1.2rem;
}

.card-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.card-logo {
  width: 2.5rem;
  height: 1.5rem;
  border-radius: 0.3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  // background: #f8f9fa;
  // border: 1px solid #eee;
}

.card-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.card-info {
  display: flex;
  flex-direction: column;
}

.card-name {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
  display: block;
}

.card-expiry {
  font-size: 0.8rem;
  color: #666;
  display: block;
  margin-top: 0.2rem;
}

.card-desc {
  font-size: 0.8rem;
  color: #666;
  display: block;
  margin-top: 0.2rem;
}

.select-card-btn {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 0.5rem;
  padding: 0rem 1.5rem;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
  margin-left: auto; // 确保按钮居右显示
}

.divider {
  position: relative;
  text-align: center;
  margin: 2rem 0;
  
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    right: 0;
    height: 1px;
    background: #eee;
  }
}

.divider-text {
  background: #fff;
  padding: 0 1rem;
  font-size: 0.9rem;
  color: #666;
  position: relative;
  z-index: 1;
}

.add-card-section {
  margin-top: 1rem;
}

.add-card-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border: 1px solid #eee;
  border-radius: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.add-card-item:hover {
  border-color: #764ba2;
  // background: #f8f9ff;
}

.add-card-icon {
  width: 2.5rem;
  height: 1.5rem;
  background: #f8f9fa;
  border: 1px dashed #ccc;
  border-radius: 0.3rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.plus-icon {
  font-size: 1rem;
  color: #999;
  font-weight: 300;
}

.option-arrow {
  // width: 0.8rem;
  // height: 0.8rem;
  // border-right: 2px solid #999;
  // border-top: 2px solid #999;
  // transform: rotate(45deg);
  font-size: 1.5rem;
}

@media (max-width: 600px) {
  .saved-cards-modal-full {
    max-width: 100vw;
  }
  
  // .saved-card-item {
  //   max-width: 280px;
  //   margin: 0 0.5rem;
  // }
  
  // .no-cards-image {
  //   width: max(15vw, 6rem);
  //   height: max(15vw, 6rem);
  // }
  
  .main-message {
    font-size: 0.875rem;
  }
}

// Loading状态样式 - 与SecureCheckoutModal保持一致
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 20rem;
  padding: 2rem;
  text-align: center;
}

.loading-icon {
  width: max(5vw, 2rem);
  height: max(5vw, 2rem);
  border-radius: max(2vh, 0.8rem);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: max(5vw, 2rem);
  color: #1a1a1a;
  animation: spin 1s linear infinite;
  margin-bottom: max(2vh, 1rem);
}

.loading-text {
  font-size: max(3vw, 1.1rem);
  color: #1a1a1a;
  font-weight: 500;
  // animation: fadeInOut 2s infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes fadeInOut {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}
</style> 