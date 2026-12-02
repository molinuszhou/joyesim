<template>
  <view class="saved-cards-container">
    <!-- 加载状态 -->
    <view v-if="loading" class="loading-state">
      <view class="loading-spinner">
        <view class="spinner"></view>
      </view>
      <view class="loading-text">{{ t('common.loading') || '加载中...' }}</view>
    </view>
    
    <!-- 有数据时的展示 -->
    <view v-else-if="hasCards" class="cards-content">
      <!-- 银行名称 -->
      <view class="bank-name">{{ cards[currentCardIndex]?.bankName }}</view>
      
      <!-- 银行卡展示区域 -->
      <view class="cards-display">
        <view class="card-container" 
              @touchstart="onTouchStart" 
              @touchmove="onTouchMove" 
              @touchend="onTouchEnd">
          <!-- 当前卡片 -->
          <view
            v-if="cards.length && cards[currentCardIndex]"
            :key="`card-${currentCardIndex}-${cards[currentCardIndex].id}`"
            class="credit-card swiper-card"
            :class="cards[currentCardIndex].cardColor"
          >
              <view class="card-chip">
                <image src="/static/img/card1.svg" class="chip-image" />
              </view>
              <view class="card-number">{{ cards[currentCardIndex].cardNumber }}</view>
              <view class="card-expiry">
                <text class="expiry-label">{{ t('savedCards.expiryDate') }}</text>
                <text class="expiry-date">{{ cards[currentCardIndex].expiryDate }}</text>
              </view>
              <view class="card-brand">
                <image :src="getCardBrandImage(cards[currentCardIndex].cardType)" class="brand-image" />
              </view>
              <view class="card-actions">
                <view class="action-icon edit-icon" @click.stop="handleEditCard">
                  <span class="iconfont icon-bianji"></span>
                </view>
                <view class="action-icon delete-icon" @click.stop="handleDeleteCard">
                  <span class="iconfont icon-shanchu"></span>
                </view>
              </view>
            </view>
        </view>
        
        <!-- 分页指示器 -->
        <view class="pagination-dots">
          <view 
            v-for="(card, index) in cards" 
            :key="card.id"
            class="dot" 
            :class="{ active: currentCardIndex === index }"
            @click="switchCard(index)"
          ></view>
        </view>
      </view>
    
    <!-- 安全信息 -->
    <view class="security-info">
      <view class="security-title">{{ t('savedCards.securityDetails') }}</view>
      <view class="security-text">
        {{ t('savedCards.securityDescription') }}
        <!-- <text class="learn-more">{{ t('savedCards.learnMore') }}</text> -->
      </view>
      <view class="stripe-powered">
        <text class="stripe-text">{{ t('savedCards.poweredByStripe') }}</text>
      </view>
    </view>
    
    <!-- 添加新卡按钮 -->
    <view class="add-card-button" @click="handleAddCard">
      <text class="add-card-text">{{ t('savedCards.addNewCard') }}</text>
    </view>
  </view>
    
    <!-- 无数据时的展示 -->
    <view v-else-if="!loading && !hasCards" class="empty-content">
      <!-- 空状态插图 -->
      <view class="empty-illustration">
        <!-- 人物 -->
        <view class="person">
          <view class="person-body">
            <view class="person-head">
              <view class="person-hair"></view>
              <view class="person-face"></view>
            </view>
            <view class="person-torso">
              <view class="person-jacket"></view>
              <view class="person-arms">
                <view class="person-arm left-arm"></view>
                <view class="person-arm right-arm">
                  <view class="smartphone"></view>
                </view>
              </view>
            </view>
            <view class="person-legs">
              <view class="person-leg left-leg"></view>
              <view class="person-leg right-leg"></view>
            </view>
          </view>
        </view>

        <!-- 信用卡 -->
        <view class="empty-credit-cards">
          <view class="empty-card yellow-card">
            <view class="empty-card-chip"></view>
            <view class="empty-card-number">**** **** **** 1234</view>
          </view>
          <view class="empty-card blue-card">
            <view class="empty-card-chip gold-chip"></view>
            <view class="empty-card-number">**** **** **** 5678</view>
          </view>
        </view>

        <!-- 背景元素 -->
        <view class="background-elements">
          <view class="windmill">
            <view class="windmill-base"></view>
            <view class="windmill-blades"></view>
          </view>
          <view class="leaning-tower">
            <view class="tower-base"></view>
            <view class="tower-top"></view>
          </view>
          <view class="hot-air-balloon">
            <view class="balloon-body"></view>
            <view class="balloon-basket"></view>
          </view>
          <view class="foliage">
            <view class="leaf leaf-1"></view>
            <view class="leaf leaf-2"></view>
            <view class="leaf leaf-3"></view>
          </view>
        </view>
      </view>

      <!-- 空状态文字 -->
      <view class="empty-message">
        <text class="main-message">{{ t('savedCards.noCardsMessage') }}</text>
        <text class="sub-message">{{ t('savedCards.noCardsSubMessage') }}</text>
      </view>

      <!-- 添加按钮 -->
      <view class="add-button-container">
        <button class="add-button" @click="handleAddCard">
          <text class="add-button-text">{{ t('savedCards.addNewCard') }}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t } from '@/utils/i18n.js'
import { getBankCards, deleteBankCard } from '@/api/payment.js'
import { getUserInfo } from '@/api/auth.js'
import "@/static/fonts/iconfont.css"
import { trackPageView, trackPageHide } from '@/utils/analytics.js'

const props = defineProps({
  // 移除hasCards和cards的props，改为内部管理
})

const emit = defineEmits(['add-card', 'edit-card', 'delete-card'])

// 内部数据管理
const cards = ref([])
const loading = ref(false)
const currentCardIndex = ref(0)
const hasCards = computed(() => cards.value.length > 0)
const currentCard = computed(() => cards.value[currentCardIndex.value])

let startX = 0
let deltaX = 0

// 加载银行卡数据
const loadBankCards = async () => {
  try {
    loading.value = true
    const response = await getBankCards()
    
    if (response && response.success !== false && response.data) {
      // 将API返回的数据转换为组件需要的格式
      cards.value = response.data.map(card => ({
        id: card.id,
        bankName: card.card_name,
        cardNumber: `**** **** **** ${card.last_four_digits}`,
        expiryDate: `${card.expiry_month}/${card.expiry_year}`,
        cardType: card.card_brand || 'Visa',
        cardColor: getCardColor(card.card_brand),
        cardholderName: card.cardholder_name,
        isDefault: card.is_default
      }))
      
      // 确保第一张卡片正确显示
      if (cards.value.length > 0) {
        setCurrentCard(0)
      }
    } else {
      console.error('获取银行卡列表失败:', response?.message)
      cards.value = []
    }
  } catch (error) {
    console.error('加载银行卡失败:', error)
    cards.value = []
    uni.showToast({
      title: t('savedCards.loadFailed') || '加载银行卡失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 根据银行卡类型获取卡片颜色
const getCardColor = (cardBrand) => {
  const colorMap = {
    'Visa': 'gradient-1',
    'MasterCard': 'gradient-2', 
    'American Express': 'gradient-3',
    'UnionPay': 'gradient-1',
    'JCB': 'gradient-2'
  }
  return colorMap[cardBrand] || 'gradient-1'
}

// 设置当前卡片
const setCurrentCard = (index) => {
  if (index >= 0 && index < cards.value.length && index !== currentCardIndex.value) {
    currentCardIndex.value = index
  }
}

// 组件挂载时加载数据
onMounted(() => {
  loadBankCards()
})

const handleAddCard = () => {
  emit('add-card')
}

const handleEditCard = () => {
  emit('edit-card', currentCard.value)
}

const handleDeleteCard = async () => {
  uni.showModal({
    title: t('savedCards.deleteConfirm'),
    content: t('savedCards.deleteCardConfirm'),
    confirmText: t('common.confirm'),
    cancelText: t('common.cancel'),
    success: async (res) => {
      if (res.confirm) {
        try {
          // 获取用户ID
          const userInfo = getUserInfo()
          if (!userInfo || !userInfo.id) {
            uni.showToast({
              title: t('savedCards.userNotFound') || '用户信息获取失败，请重新登录',
              icon: 'none'
            })
            return
          }
          
          const response = await deleteBankCard(userInfo.id, currentCard.value.id)
          
          if (response && response.success !== false) {
            uni.showToast({
              title: t('savedCards.deleteSuccess') || '删除成功',
              icon: 'success'
            })
            
            // 重新加载银行卡列表
            await loadBankCards()
            
            // 触发删除事件（用于父组件监听）
            emit('delete-card', currentCard.value)
          } else {
            uni.showToast({
              title: response?.message || t('savedCards.deleteFailed') || '删除失败',
              icon: 'none'
            })
          }
        } catch (error) {
          console.error('删除银行卡失败:', error)
          uni.showToast({
            title: t('savedCards.deleteFailed') || '删除失败',
            icon: 'none'
          })
        }
      }
    }
  })
}

const switchCard = (index) => {
  setCurrentCard(index)
}
// 获取银行卡品牌图片
const getCardBrandImage = (cardType) => {
  const brandMap = {
    'UnionPay': '/static/img/UnionPay.svg',
    'Visa': '/static/img/visa.svg',
    'Mastercard': '/static/img/card3.svg',
    'American Express': '/static/img/amex.svg',
    'JCB': '/static/img/jcb.svg',
    'Discover': '/static/img/discover.svg'
  }
  return brandMap[cardType] || '/static/img/UnionPay.svg'
}

// 触摸开始
function onTouchStart(e) {
  if (!cards.value || cards.value.length <= 1) return
  
  // 记录触摸开始位置
  startX = e.touches[0].clientX
  deltaX = 0
  
  // 防止触摸事件冒泡
  e.stopPropagation()
}

// 触摸移动
function onTouchMove(e) {
  if (!cards.value || cards.value.length <= 1) return
  
  // 阻止默认行为，防止页面滚动干扰
  e.preventDefault()
  
  deltaX = e.touches[0].clientX - startX
}

// 触摸结束
function onTouchEnd(e) {
  if (!cards.value || cards.value.length <= 1) {
    startX = 0
    deltaX = 0
    return
  }
  
  // 降低触摸阈值，提高在iPhone上的响应性
  if (Math.abs(deltaX) > 30) { // 触摸阈值从50降低到30
    if (deltaX < 0) {
      // 向左滑动，显示下一张卡片
      const nextIndex = (currentCardIndex.value + 1) % cards.value.length
      setCurrentCard(nextIndex)
    } else {
      // 向右滑动，显示上一张卡片
      const prevIndex = (currentCardIndex.value - 1 + cards.value.length) % cards.value.length
      setCurrentCard(prevIndex)
    }
  }
  
  // 防止触摸事件冒泡
  e.stopPropagation()
  
  startX = 0
  deltaX = 0
}

// 页面显示时追踪
onPageShow(() => {
  trackPageView()
})

// 页面隐藏时追踪
onPageHide(() => {
  trackPageHide()
})

// 暴露方法给父组件
defineExpose({
  loadBankCards
})
</script>

<style lang="scss" scoped>
.saved-cards-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  height: inherit;
}

// Loading状态样式 - 上下居中显示
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  min-height: 100vh;
  padding: max(4vh, 2rem);
  text-align: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  z-index: 1000;
}

.loading-spinner {
  margin-bottom: max(2vh, 1rem);
}

.spinner {
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  border: 3px solid #f3f3f3;
  border-top: 3px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  font-weight: 500;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

// 有数据时的样式
.cards-content {
  display: flex;
  flex-direction: column;
  // padding: max(1vh, 0.5rem) max(2vw, 1rem);
  padding: 0;
  gap: max(1.5vh, 0.75rem);
  flex: 1;
}

.bank-name {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a1a;
  text-align: center;
}

.cards-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: max(2vh, 1rem);
  position: relative;
}



.card-container {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: max(20vh, 10rem);
  position: relative;
  /* 优化触摸体验 */
  touch-action: pan-x;
  -webkit-user-select: none;
  user-select: none;
  /* 确保触摸事件正常工作 */
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  -khtml-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
  /* 参考BuyNowModal的优化 */
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  /* 减少重绘和重排 */
  contain: layout style paint;
}

.swiper-card {
  margin: 0 auto;
  width: max(70vw, 18rem);
  /* 参考BuyNowModal的swiper-card样式 */
  transition: opacity 0.2s ease-in-out;
  /* 优化触摸切换 */
  will-change: opacity;
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  /* 确保触摸事件正常工作 */
  position: relative;
  z-index: 2;
}


.credit-card {
  position: relative;
  width: max(70vw, 18rem);
  height: max(22vh, 11rem);
  border-radius: 1rem;
  padding: max(3vh, 1.5rem);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  
  &.gradient-1 {
    background: linear-gradient(135deg, #667eea8a 0%, #764ba2 50%, #f093fb 100%);
  }
  
  &.gradient-2 {
    background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 50%, #fecfef 100%);
  }
  
  &.gradient-3 {
    background: linear-gradient(135deg, #a8edea 0%, #fed6e3 50%, #fed6e3 100%);
  }
}

.card-chip {
  width: max(8vw, 3rem);
  height: max(6vw, 2.5rem);
  margin-bottom: auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chip-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.card-number {
  font-size: 1.5rem;
  color: white;
  font-weight: 600;
  letter-spacing: 0.125rem;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  width: 100%;
  padding: 0 max(3vw, 1.5rem);
}

.card-expiry {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  position: absolute;
  bottom: max(3vh, 1.5rem);
  left: max(3vw, 1.5rem);
}

.expiry-label {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.8);
}

.expiry-date {
  font-size: 1rem;
  color: white;
  font-weight: 600;
}

.card-brand {
  position: absolute;
  bottom: max(3vh, 1.5rem);
  right: max(3vw, 1.5rem);
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand-image {
  width: max(12vw, 4rem);
  height: max(6vw, 2rem);
  object-fit: contain;
}

.card-actions {
  position: absolute;
  top: max(2vh, 1rem);
  right: max(2vw, 1rem);
  display: flex;
  gap: max(1vw, 0.5rem);
  z-index: 10;
}

.action-icon {
  width: max(6vw, 1.5rem);
  height: max(6vw, 1.5rem);
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  
  &:hover {
    background: rgba(255, 255, 255, 0.25);
    border-color: rgba(255, 255, 255, 0.5);
  }
  
  &:active {
    transform: scale(0.95);
    background: rgba(255, 255, 255, 0.3);
  }
}

.action-icon .iconfont {
  font-size: 0.875rem;
  color: white;
}

.pagination-dots {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.8rem;
}

.dot {
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 50%;
  background: #e0e0e0;
  transition: background 0.2s;
  cursor: pointer;
  /* 确保触摸事件正常工作 */
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  /* 参考BuyNowModal的dot样式 */
  user-select: none;
  -webkit-user-select: none;
}

.dot.active {
  background: #444;
}

.security-info {
  background: white;
  border-radius: 1rem;
  padding: max(2vh, 1rem);
  box-shadow: 0 max(0.5vh, 0.25rem) max(2vh, 1rem) rgba(0, 0, 0, 0.05);
}

.security-title {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: max(2vh, 1rem);
}

.security-text {
  font-size: 0.875rem;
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
  font-size: 0.75rem;
  color: #667eea;
  padding: max(1vh, 0.5rem) max(3vw, 1rem);
  border: 0.0625rem solid #667eea;
  border-radius: 0.25rem;
  background: white;
}

.add-card-button {
  background: linear-gradient(to right, #667eea8a, #764ba2);
  border-radius: 0.5rem;
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.add-card-text {
  font-size: 1rem;
  color: white;
  font-weight: 500;
}

// 无数据时的样式
.empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: max(4vh, 2rem) max(4vw, 1.5rem);
}

.empty-illustration {
  position: relative;
  width: max(60vw, 20rem);
  height: max(30vh, 12rem);
  margin-bottom: max(4vh, 2rem);
  flex-shrink: 0;
}

// 人物样式
.person {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.person-body {
  position: relative;
}

.person-head {
  position: relative;
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  background: #8B4513;
  border-radius: 50%;
  margin-bottom: 0.5rem;
}

.person-hair {
  position: absolute;
  top: -0.25rem;
  left: 50%;
  transform: translateX(-50%);
  width: max(10vw, 3.5rem);
  height: max(4vw, 1.5rem);
  background: #654321;
  border-radius: 50% 50% 0 0;
}

.person-face {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: max(6vw, 2.5rem);
  height: max(6vw, 2.5rem);
  background: #FFE4B5;
  border-radius: 50%;
}

.person-torso {
  position: relative;
  width: max(12vw, 4rem);
  height: max(16vw, 5rem);
  background: #FFD700;
  border-radius: 1rem 1rem 0 0;
  margin-bottom: 0.5rem;
}

.person-jacket {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  border-radius: 1rem 1rem 0 0;
}

.person-arms {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.person-arm {
  position: absolute;
  width: max(3vw, 1rem);
  height: max(12vw, 4rem);
  background: #FFE4B5;
  border-radius: 0.5rem;
}

.left-arm {
  left: -0.5rem;
  top: 1rem;
  transform: rotate(-15deg);
}

.right-arm {
  right: -0.5rem;
  top: 1rem;
  transform: rotate(15deg);
}

.smartphone {
  position: absolute;
  bottom: -0.5rem;
  right: -0.25rem;
  width: max(4vw, 1.5rem);
  height: max(6vw, 2.5rem);
  background: #1a1a1a;
  border-radius: 0.25rem;
  border: 0.125rem solid #333;
}

.person-legs {
  display: flex;
  gap: 0.5rem;
}

.person-leg {
  width: max(4vw, 1.5rem);
  height: max(12vw, 4rem);
  background: #4169E1;
  border-radius: 0.5rem;
}

// 空状态插图中的信用卡样式
.empty-credit-cards {
  position: absolute;
  top: 20%;
  left: 10%;
  z-index: 5;
}

.empty-card {
  position: relative;
  width: max(20vw, 8rem);
  height: max(12vw, 5rem);
  border-radius: 0.75rem;
  margin-bottom: 0.5rem;
  box-shadow: 0 0.25rem 1rem rgba(0, 0, 0, 0.2);
}

.yellow-card {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  transform: rotate(-5deg);
}

.blue-card {
  background: linear-gradient(135deg, #4169E1 0%, #1E90FF 100%);
  transform: rotate(5deg);
  margin-left: 1rem;
}

.empty-card-chip {
  position: absolute;
  top: 0.75rem;
  left: 0.75rem;
  width: max(4vw, 2rem);
  height: max(3vw, 1.5rem);
  border-radius: 0.25rem;
}

.gold-chip {
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
}

.empty-card-number {
  position: absolute;
  font-size: 1.5rem;
  color: white;
  font-weight: 600;
  place-self: anchor-center;
}

// 背景元素样式
.background-elements {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.windmill {
  position: absolute;
  left: 10%;
  top: 20%;
}

.windmill-base {
  width: max(6vw, 2rem);
  height: max(12vw, 4rem);
  background: #DEB887;
  border-radius: 0.25rem;
}

.windmill-blades {
  position: absolute;
  top: -1rem;
  left: 50%;
  transform: translateX(-50%);
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  background: #FF69B4;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &::before {
    content: '';
    width: max(6vw, 2.5rem);
    height: max(6vw, 2.5rem);
    background: #FFB6C1;
    border-radius: 50%;
  }
}

.leaning-tower {
  position: absolute;
  right: 15%;
  top: 30%;
  transform: rotate(5deg);
}

.tower-base {
  width: max(4vw, 1.5rem);
  height: max(16vw, 6rem);
  background: #F5DEB3;
  border-radius: 0.25rem;
}

.tower-top {
  position: absolute;
  top: -0.5rem;
  left: 50%;
  transform: translateX(-50%);
  width: max(6vw, 2rem);
  height: max(4vw, 1.5rem);
  background: #F5DEB3;
  border-radius: 0.25rem;
}

.hot-air-balloon {
  position: absolute;
  left: 20%;
  top: 10%;
}

.balloon-body {
  width: max(8vw, 3rem);
  height: max(10vw, 4rem);
  background: linear-gradient(135deg, #FF6B6B 0%, #FF8E8E 100%);
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
}

.balloon-basket {
  position: absolute;
  bottom: -0.5rem;
  left: 50%;
  transform: translateX(-50%);
  width: max(3vw, 1rem);
  height: max(2vw, 0.75rem);
  background: #8B4513;
  border-radius: 0.25rem;
}

.foliage {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: max(8vw, 3rem);
}

.leaf {
  position: absolute;
  width: max(4vw, 1.5rem);
  height: max(6vw, 2rem);
  background: #228B22;
  border-radius: 50% 0 50% 0;
}

.leaf-1 {
  left: 10%;
  bottom: 0;
  transform: rotate(45deg);
}

.leaf-2 {
  left: 30%;
  bottom: 0.5rem;
  transform: rotate(-30deg);
}

.leaf-3 {
  right: 20%;
  bottom: 0;
  transform: rotate(60deg);
}

.empty-message {
  text-align: center;
  margin-bottom: max(4vh, 2rem);
  max-width: 25rem;
  flex-shrink: 0;
}

.main-message {
  display: block;
  font-size: 1.125rem;
  color: #1a1a1a;
  font-weight: 600;
  margin-bottom: 0.75rem;
  line-height: 1.4;
}

.sub-message {
  display: block;
  font-size: 0.875rem;
  color: #666;
  line-height: 1.5;
}

.add-button-container {
  width: 100%;
  max-width: 20rem;
  flex-shrink: 0;
}

.add-button {
  width: 100%;
  padding: 0 max(4vw, 1.5rem);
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

.add-button-text {
  color: white;
  font-weight: 500;
}


@media screen and (max-width: 21.875rem) {
  .cards-content {
    // padding: 1rem;
    gap: 0.75rem;
  }
  
  .credit-card {
    height: max(18vh, 9rem);
    padding: 1rem;
    width: max(80vw, 16rem);
  }
  
  .swiper-card {
    width: max(80vw, 16rem);
  }
  
  .card-number {
    font-size: 1rem;
  }
  
  .brand-image {
    width: max(10vw, 3rem);
    height: max(5vw, 1.5rem);
  }
  
  .empty-content {
    padding: 1rem;
  }
  
  .empty-illustration {
    width: 100%;
    height: max(25vh, 10rem);
  }
  
  .main-message {
    font-size: 1rem;
  }
  
  .sub-message {
    font-size: 0.8125rem;
  }
  
  .spinner {
    width: max(6vw, 2.5rem);
    height: max(6vw, 2.5rem);
    border-width: 3px;
  }
  
  .loading-text {
    font-size: max(2.5vw, 0.875rem);
  }
  
  .loading-state {
    height: 100vh;
    min-height: 100vh;
  }
}

@media screen and (max-height: 43.75rem) {
  .cards-content {
    // padding: 1rem 1.5rem;
    gap: 0.75rem;
  }
  
  .credit-card {
    height: max(16vh, 8rem);
  }
  
  .swiper-card {
    width: max(70vw, 16rem);
  }
  
  .brand-image {
    width: max(10vw, 3rem);
    height: max(5vw, 1.5rem);
  }
  
  .empty-content {
    padding: 1rem 1.5rem;
  }
  
  .empty-illustration {
    height: max(20vh, 8rem);
  }
  
  .loading-state {
    padding: 2rem 1.5rem;
    height: 100vh;
    min-height: 100vh;
  }
}

/* iOS特定优化 */
@supports (-webkit-touch-callout: none) {
  .card-container {
    // iOS触摸容器优化
    -webkit-overflow-scrolling: touch;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
    touch-action: pan-x;
  }
  
  .credit-card {
    // iOS卡片优化
    -webkit-transform: translate3d(0, 0, 0);
    transform: translate3d(0, 0, 0);
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  
  .action-icon {
    // iOS触摸优化
    -webkit-tap-highlight-color: transparent;
    -webkit-transform: translate3d(0, 0, 0);
    transform: translate3d(0, 0, 0);
  }
  
  .card-number {
    // iOS文字渲染优化
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}
</style> 