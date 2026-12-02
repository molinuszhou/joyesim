<template>
  <view v-if="visible" class="order-completed-mask">
    <view class="order-completed-full">
      <!-- 头部 -->
      <view class="completed-header">
        <!-- <view class="header-left">
          <image class="logo" src="/static/logo.png" mode="aspectFit" />
        </view> -->
        <text class="header-title">{{ t('order.completed') }}</text>
        <view class="header-right">
          <view class="header-close-btn" @click="handleClose">
            <span class="close-icon iconfont icon-close"></span>
          </view>
        </view>
      </view>
      
      <!-- 确认信息区域 -->
      <view class="confirmation-section">
        <view class="confirmation-content">
          <view class="success-icon">
            <span class="checkmark">✓</span>
          </view>
          <text class="confirmation-title">{{ t('order.thankYou') }}</text>
          <text class="confirmation-desc">{{ t('order.confirmationSent', { email: orderData.email}) }}</text>
          <text class="order-id">{{ t('order.orderId') }} : {{ orderData.result.code }}</text>
        </view>
      </view>
      
      <!-- eSIM详情卡片 -->
      <view class="esim-details-card">
        <view class="card-header">
          <text class="change-text">{{ productData.operator.title }}</text>
          <view class="esim-chip-overlay">
            <view class="esim-card">
              <view class="card-logo" :style="{ backgroundImage: `url(${productData.operator.image_url})`,
                height: '100%', backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }"></view>
            </view>
          </view>
        </view>
          <view class="esim-specs">
           <view class="spec-row">
             <view class="spec-label">
               <span class="spec-icon iconfont icon-banbengengxin"></span>
               {{ t('esim.coverage') }}
             </view>
             <view 
               v-if="shouldShowCoverageClickable" 
               class="spec-value coverage-value coverage-clickable" 
               @click="handleCoverageClick"
             >
               {{ coverageDisplayText }}
             </view>
             <text v-else class="spec-value coverage-area">{{ coverageDisplayText }}</text>
           </view>
           <view class="spec-row">
             <view class="spec-label">
               <span class="spec-icon iconfont icon-a-shangchuanxiazai"></span>
               {{ t('esim.data') }}
             </view>
             <text class="spec-value">{{ productData.data }}</text>
           </view>
           <view class="spec-row">
             <view class="spec-label">
               <span class="spec-icon iconfont icon-youxiaoqi"></span>
               {{ t('esim.validity') }}
             </view>
             <text class="spec-value">{{ productData.validity + ' ' + t('common.day') }}</text>
           </view>
           <view class="spec-row">
             <view class="spec-label">
               <span class="spec-icon iconfont icon-taocan"></span>
               {{ t('order.price') }}
             </view>
             <text class="spec-value">{{ '$ ' + productData.price }}</text>
           </view>
         </view>
      </view>
      
      <!-- 忠诚度计划状态 -->
      <!-- <view class="loyalty-section">
        <text class="loyalty-title">下一级别</text>
        <text class="loyalty-level">白银旅行者</text>
        <view class="progress-bar">
          <view class="progress-fill" :style="{ width: loyaltyProgress + '%' }"></view>
        </view>
        <text class="loyalty-amount">£14.88</text>
        <view class="loyalty-info">
          <text class="loyalty-desc">升级所需的剩余购买金额</text>
          <span class="info-icon iconfont icon-tongzhi"></span>
        </view>
      </view> -->
      
      <!-- 付款明细 -->
      <view class="payment-details">
        <text class="details-title">{{ t('order.paymentDetails') }}</text>
        <view class="total-row">
          <text class="total-label">{{ t('order.total') }}</text>
          <text class="total-value">{{ '$ ' + orderData.result.price + ' ' + orderData.result.currency }}</text>
        </view>
      </view>
      
      <!-- eSIM安装指导 -->
      <view class="install-guide">
        <text class="guide-title">{{ t('order.howToInstall') }}</text>
        <text class="guide-desc">{{ t('order.installDescription') }}</text>
        
                  <view class="install-actions">
            <view class="action-card" @click="goToESIMDetails">
              <view class="action-left">
                <!-- <image class="icon-img-small" src="/static/img/ICCID.svg"></image> -->
                <span class="icon iconfont icon-ICCID"></span>
                <text class="action-text">{{ t('order.goToEsimDetails') }}</text>
              </view>
              <span class="arrow-icon iconfont icon-arrowright"></span>
            </view>
          
          <!-- <view class="action-button" @click="viewESIMDetails">
            <text class="button-text">{{ t('order.viewEsimDetails') }}</text>
          </view> -->
        </view>
      </view>
    </view>
    
    <!-- eSIM详情弹框 -->
    <ESIMDetailModal
      v-if="showESIMModal"
      :visible="showESIMModal"
      :esim-data="orderData.result"
      :product-data="productData"
      :high-z-index="true"
      @close="handleESIMDetailClose"
      @purchase="handleESIMPurchase"
    />
    
    <!-- 覆盖范围详情弹框 -->
    <CoverageModal
      :visible="showCoverageModal"
      :countries="coverageCountries"
      :title="t('home.coverageTitle')"
      :show-networks="false"
      @close="showCoverageModal = false"
    />
    
    <!-- 安全结账弹框 -->
    <SecureCheckoutModal
      v-if="showSecureCheckout"
      :visible="showSecureCheckout"
      :product-data="purchaseProductData"
      @close="handleSecureCheckoutClose"
      @order-completed="handleOrderCompleted"
    />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { t } from '@/utils/i18n.js'
import ESIMDetailModal from './ESIMDetailModal.vue'
import SecureCheckoutModal from './SecureCheckoutModal.vue'
import CoverageModal from './CoverageModal.vue'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"

const props = defineProps({
  visible: Boolean,
  productData: {
    type: Object,
    default: () => ({})
  },
  orderData: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['close'])

// 响应式数据
const showESIMModal = ref(false)
const loyaltyProgress = ref(65) // 忠诚度进度百分比
const showSecureCheckout = ref(false)
const purchaseProductData = ref({})
const showCoverageModal = ref(false)


// 计算覆盖范围显示文本
const coverageDisplayText = computed(() => {
  if (props.productData?.operator?.countries && props.productData.operator.countries.length > 0) {
    const count = props.productData.operator.countries.length
    if (count > 1) {
      return t('globalEsim.countriesRegions', { count })
    }
    return props.productData.operator.countries[0]?.title || props.productData?.region || props.productData?.coverage || ''
  }
  return props.productData?.region || props.productData?.coverage || ''
})

const coverageCountries = computed(() => {
  if (props.productData?.operator?.countries) {
    return props.productData.operator.countries
  }
  return []
})

const shouldShowCoverageClickable = computed(() => {
  return coverageCountries.value.length > 1
})

const handleCoverageClick = () => {
  if (coverageCountries.value.length > 1) {
    showCoverageModal.value = true
  }
}

// 跳转到eSIM详细信息
function goToESIMDetails() {
  showESIMModal.value = true
}

// 查看eSIM详细信息
function viewESIMDetails() {
  showESIMModal.value = true
}

// 处理eSIM详情关闭
function handleESIMDetailClose() {
  showESIMModal.value = false
  // 关闭 OrderCompletedModal 并导航到 myesim 页面
  emit('close')
  // 延迟导航，确保模态框关闭动画完成
  setTimeout(() => {
    uni.switchTab({
      url: '/pages/myesim/myesim'
    })
  }, 300)
}

// 处理eSIM详情中的购买事件
function handleESIMPurchase(plan) {
  purchaseProductData.value = plan
  showSecureCheckout.value = true
}

// 处理安全结账关闭
function handleSecureCheckoutClose() {
  showSecureCheckout.value = false
}

// 处理订单完成
function handleOrderCompleted(data) {
  console.log('订单完成:', data)
  uni.showToast({
    title: t('esim.purchaseSuccess'),
    icon: 'success'
  })
  showSecureCheckout.value = false
}

// 处理关闭按钮点击
function handleClose() {
  emit('close')
}
</script>

<style scoped lang="scss">
.order-completed-mask {
  position: fixed;
  // left: 0;
  // top: 0;
  // right: 0;
  // bottom: 0;
  width: 100vw;
  height: 100vh;
  background: #f5f5f5;
  z-index: 10002;
  display: flex;
  // align-items: center;
  // justify-content: center;
  /* 为iPhone状态栏预留空间 */
  padding-top: env(safe-area-inset-top, max(4vh, 2rem));
  /* 确保在Android设备上也有适当的顶部间距 */
  padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
}

.order-completed-full {
  width: 100vw;
  height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  position: relative;
  max-width: 600px;
  margin: 0 auto;
  overflow-y: auto;
  padding: max(2vh, 1rem);
}

// 头部
.completed-header {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(1.5vh, 0.75rem) max(3vw, 1.5rem);
  background: #fff;
  border-bottom: 1px solid #eee;
  /* 确保头部不会被状态栏遮挡 */
  position: sticky;
  top: 0;
  z-index: 10;
  position: relative;
}

.header-left {
  display: flex;
  align-items: center;
}

.logo {
  width: max(8vw, 3rem);
  height: max(4vw, 1.5rem);
  object-fit: contain;
}

.header-title {
  font-size: max(3.5vw, 1.2rem);
  font-weight: 600;
  color: #333;
  text-align: center;
  width: 100%;
}

.header-right {
  position: absolute;
  right: max(3vw, 1.5rem);
  top: 50%;
  transform: translateY(-50%);
  width: max(8vw, 3rem);
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-close-btn {
  width: max(5vw, 2rem);
  height: max(5vw, 2rem);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: background 0.2s;
  
  &:active {
    background: #f5f5f5;
  }
}

.close-icon {
  font-size: max(2.4vw, 1.2rem);
  color: #666;
  font-weight: 300;
}

// 确认信息区域
.confirmation-section {
  background: #fff;
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem);
  border-bottom: 1px solid #eee;
  padding-top: 0;
}

.confirmation-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.success-icon {
  width: max(4vw, 2rem);
  height: max(4vw, 2rem);
  background: green;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rem solid #fff;
}

.checkmark {
  color: #fff;
  font-size: max(3vw, 1.5rem);
  font-weight: bold;
}

.confirmation-title {
  font-size: max(2vw, 1rem);
  font-weight: 600;
  color: #333;
  margin-bottom: max(1vh, 0.5rem);
}

.confirmation-desc {
  font-size: max(1.4vw, 0.875rem);
  color: #666;
  margin-bottom: max(1vh, 0.5rem);
  line-height: 1.4;
}

.order-id {
  font-size: max(1.4vw, 0.875rem);
  color: #666;
}

// eSIM详情卡片
.esim-details-card {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  // margin: max(2vh, 1rem) max(4vw, 1.5rem);
  margin: max(2vh, 1rem) 0;
  border-radius: max(1vh, 0.5rem);
  padding: max(3vh, 1.5rem);
  color: #fff;
  position: relative;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: max(2vh, 1rem);
}

.change-text {
  font-size: max(3vw, 1rem);
  font-weight: 500;
  align-self: center;
}

.esim-chip-overlay {
  background: rgba(255, 255, 255, 0.1);
  border-radius: max(1vh, 0.5rem);
  // padding: max(1vh, 0.5rem) max(2vw, 1rem);
  display: flex;
  align-items: center;
  gap: max(1vw, 0.5rem);
  position: relative;
}
.esim-card{
  width: max(20vw, 8rem);
  height: max(12vw, 5rem);
  // background: #fff;
  border-radius: max(1vh, 0.5rem);
  // padding: max(1vh, 0.5rem);
  position: relative;
  color: #333;
}

.chip-pattern {
  display: flex;
  align-items: center;
  gap: max(0.5vw, 0.25rem);
}

.star-icon {
  color: #fff;
  font-size: max(2vw, 0.75rem);
}

.red-star {
  color: #ff4444;
  font-size: max(2vw, 0.75rem);
}

.change-label {
  font-size: max(2.5vw, 0.875rem);
  font-weight: 600;
  color: #fff;
}

.chip-icon {
  width: max(3vw, 1rem);
  height: max(2vw, 0.75rem);
  background: #fff;
  border-radius: max(0.5vw, 0.25rem);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: max(0.5vw, 0.25rem);
    left: max(0.5vw, 0.25rem);
    right: max(0.5vw, 0.25rem);
    bottom: max(0.5vw, 0.25rem);
    background: #ccc;
    border-radius: max(0.25vw, 0.125rem);
  }
}

.esim-specs {
  display: flex;
  flex-direction: column;
  gap: max(1.5vh, 0.75rem);
}

.spec-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.spec-label {
  display: flex;
  align-items: center;
  font-size: max(3vw, 1rem);
  gap: max(1vw, 0.5rem);
}

.spec-icon {
  font-size: max(3vw, 1rem);
  color: rgba(255, 255, 255, 0.8);
}

.spec-value {
  font-weight: 500;
  font-size: max(3vw, 1rem);
}

.coverage-area {
  font-size: max(3vw, 1rem);
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  display: block;
}

.coverage-value {
  font-size: max(3vw, 1rem);
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  border: 1px dashed rgba(255, 255, 255, 0.8);
  padding: max(0.2rem, 4rpx) max(0.5rem, 10rpx);
  border-radius: max(0.3rem, 6rpx);
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-block;
}

.coverage-clickable {
  cursor: pointer;
}

.coverage-value:active {
  background-color: rgba(255, 255, 255, 0.1);
  transform: scale(0.98);
}

// 忠诚度计划状态
.loyalty-section {
  background: linear-gradient(135deg, #ff6b6b 0%, #ffa500 100%);
  margin: 0 max(4vw, 1.5rem) max(2vh, 1rem);
  padding: max(3vh, 1.5rem);
  border-radius: max(2vh, 1rem);
  color: #fff;
}

.loyalty-title {
  font-size: max(3vw, 1rem);
  color: rgba(255, 255, 255, 0.8);
  display: block;
  margin-bottom: max(0.5vh, 0.25rem);
}

.loyalty-level {
  font-size: max(4vw, 1.25rem);
  font-weight: 600;
  display: block;
  margin-bottom: max(2vh, 1rem);
}

.progress-bar {
  width: 100%;
  height: max(1vh, 0.5rem);
  background: rgba(255, 255, 255, 0.3);
  border-radius: max(0.5vh, 0.25rem);
  margin-bottom: max(1vh, 0.5rem);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #fff;
  border-radius: max(0.5vh, 0.25rem);
  transition: width 0.3s ease;
}

.loyalty-amount {
  font-size: max(4vw, 1.25rem);
  font-weight: 600;
  display: block;
  margin-bottom: max(0.5vh, 0.25rem);
}

.loyalty-info {
  display: flex;
  align-items: center;
  gap: max(1vw, 0.5rem);
}

.loyalty-desc {
  font-size: max(2.5vw, 0.875rem);
  color: rgba(255, 255, 255, 0.8);
}

.info-icon {
  font-size: max(2.5vw, 0.875rem);
  color: rgba(255, 255, 255, 0.8);
}

// 付款明细
.payment-details {
  background: #fff;
  margin: 0 0 max(2vh, 1rem);
  padding: max(3vh, 1.5rem);
  border-radius: max(1vh, 0.5rem);
}

.details-title {
  font-size: max(2vw, 1rem);
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: max(2vh, 1rem);
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.total-label {
  font-size: max(3vw, 1rem);
  color: #333;
}

.total-value {
  font-size: max(3vw, 1rem);
  font-weight: 600;
  color: #333;
}

// eSIM安装指导
.install-guide {
  background: #fff;
  // margin: 0 max(4vw, 1.5rem) max(4vh, 2rem);
  margin: 0 0 max(4vh, 2rem);
  padding: max(3vh, 1.5rem);
  border-radius: max(1vh, 0.5rem);
}

.guide-title {
  font-size: max(2vw, 1rem);
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: max(1vh, 0.5rem);
}

.guide-desc {
  font-size: max(2vw, 1rem);
  color: #666;
  line-height: 1.4;
  margin-bottom: max(2vh, 1rem);
}

.install-actions {
  display: flex;
  flex-direction: column;
  gap: max(2vh, 1rem);
  margin-top: max(2vh, 1rem);
}

.action-card {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
  padding: max(1.5vh, 0.75rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:active {
    background: #f8f9fa;
  }
}

.action-left {
  display: flex;
  align-items: center;
  gap: max(2vw, 1rem);
}

.chip-icon-small {
  width: max(4vw, 1.5rem);
  height: max(3vw, 1rem);
  background: #666;
  border-radius: max(0.5vw, 0.25rem);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: max(0.5vw, 0.25rem);
    left: max(0.5vw, 0.25rem);
    right: max(0.5vw, 0.25rem);
    bottom: max(0.5vw, 0.25rem);
    background: #999;
    border-radius: max(0.25vw, 0.125rem);
  }
}

.action-text {
  font-size: max(2vw, 1rem);
  color: #333;
}

.icon-img-small {
  width: max(3vw, 1rem);
  height: max(3vw, 1rem);
}

.arrow-icon {
  font-size: max(2vw, 1rem);
  color: #999;
}

.action-button {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: max(1vh, 0.5rem);
  padding: max(1.5vh, 0.75rem);
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.button-text {
  font-size: max(2vw, 1rem);
  font-weight: 600;
  color: #fff;
}

// 响应式设计
@media (max-width: 600px) {
  .order-completed-full {
    max-width: 100vw;
  }
}

/* iOS设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 2) {
  .order-completed-mask {
    padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
  }
  
  .order-completed-full {
    -webkit-overflow-scrolling: touch;
    overflow-scrolling: touch;
  }
}

/* Android设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 1.5) {
  .order-completed-mask {
    padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
  }
}

@media (max-width: 350px) {
  .completed-header {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
  
  .confirmation-section,
  .esim-details-card,
  .loyalty-section,
  .payment-details,
  .install-guide {
    margin-left: max(3vw, 1rem);
    margin-right: max(3vw, 1rem);
  }
  
  .esim-details-card,
  .loyalty-section,
  .payment-details,
  .install-guide {
    padding: max(2vh, 1rem);
  }
}
</style> 