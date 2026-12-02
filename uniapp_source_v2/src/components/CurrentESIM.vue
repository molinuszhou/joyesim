<template>
  <view class="current-esim">
    <!-- 加载状态 -->
    <view v-if="loading" class="loading-container">
      <view class="loading-spinner"></view>
      <text class="loading-text">{{ t('common.loading') }}</text>
    </view>
    
    <!-- 有eSIM数据时显示 -->
    <view v-else class="esim-content">
      <!-- eSIM卡片 -->
      <view v-if="esimList && esimList.length">
        <view class="esim-card" v-for="(item, index) in esimList" :key="item.sims && item.sims[0] ? item.sims[0].iccid : index">
        <!-- 品牌横幅 -->
        <view class="brand-banner" v-if="operatorMap[item?.sims[0]?.iccid]?.operator">
          <view class="brand-logo">
            <text class="brand-text">{{ operatorMap[item?.sims[0]?.iccid]?.operator?.title }}</text>
          </view>
          <view class="esim-chip">
            <div class="chip-icon" :style="{ backgroundImage: `url(${operatorMap[item?.sims[0]?.iccid]?.operator?.image_url})`,
              backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center'
            }">
            </div>
          </view>
        </view>

        <!-- eSIM详情 -->
        <view class="esim-details">
          <!-- 套餐名称 -->
          <!-- <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-star"></text>
              <text class="detail-label">{{ t('esim.welcomePackage') }}</text>
            </view>
            <text class="detail-value">{{ t('esim.free') }}</text>
          </view> -->

          <!-- ICCID -->
          <view class="detail-row">
            <view class="detail-left">
              <image class="detail-icon detail-icon-img" src="/static/img/ICCID.svg"></image>
              <text class="detail-label">ICCID</text>
            </view>
            <text class="detail-value">{{ item?.sims[0]?.iccid }}</text>
          </view>

          <!-- 覆盖范围 -->
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-banbengengxin"></text>
              <text class="detail-label">{{ t('esim.coverage') }}</text>
            </view>
            <view 
              v-if="shouldShowCoverageClickable(item)" 
              class="detail-value coverage-value" 
              @click="handleCoverageClick(item)"
            >
              {{ getCoverageDisplayText(item) }}
            </view>
            <text v-else class="detail-value">{{ getCoverageDisplayText(item) }}</text>
          </view>

          <!-- 剩余数据 -->
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-a-shangchuanxiazai"></text>
              <text class="detail-label">{{ t('esim.remainingData') }}</text>
            </view>
            <text class="detail-value">{{ formatUsage(item?.simUsage) }}</text>
          </view>
        </view>

        <!-- 操作按钮 -->
        <view class="action-buttons">
          <view 
            class="btn btn-primary" 
            :class="{ 'btn-disabled': isOperatorDiscontinued(item) }"
            @click="handleRecharge(item)"
          >
            <text class="btn-text">{{ t('esim.recharge') }}</text>
          </view>
          <view class="btn btn-secondary" @click="handleDetails(item)">
            <text class="btn-text">{{ t('esim.details') }}</text>
          </view>
        </view>
      </view>
      </view>
      <!-- 没有eSIM数据时显示 -->
      <view v-if="!esimList || !esimList.length" class="no-current-esim">
        <image 
          class="no-data-image" 
          src="/static/img/use-your-free-credit.svg" 
          mode="aspectFit"
        ></image>
        <text class="no-data-text">{{ t('currentEsim.noCurrentEsim') }}</text>
        <text class="no-data-desc">{{ t('currentEsim.noCurrentEsimDesc') }}</text>
      </view>

      <!-- 购买新eSIM区域 -->
      <view class="buy-new-section">
        <text class="buy-title">{{ t('esim.wantToBuyNew') }}</text>
        <text class="buy-desc">{{ t('esim.visitStoreToChoose') }}</text>
        <view class="buy-btn" @click="handleBuyNew">
          <text class="buy-btn-text">{{ t('esim.buyEsim') }}</text>
        </view>
      </view>
    </view>
    
    <!-- 覆盖范围详情弹框 -->
    <CoverageModal
      :visible="showCoverageModal"
      :countries="coverageCountries"
      :title="t('home.coverageTitle')"
      :show-networks="false"
      @close="showCoverageModal = false"
    />
  </view>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import { getSimUsage } from '@/api/order.js'
import CoverageModal from './CoverageModal.vue'

const props = defineProps({
  ordersData: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  operatorMap: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['archive', 'show-detail', 'purchase'])

const esimList = ref([])
const operatorMap = computed(() => props.operatorMap)
const showCoverageModal = ref(false)
const coverageCountries = ref([])

const getCoverageDisplayText = (item) => {
  const iccid = item?.sims?.[0]?.iccid
  if (!iccid) return ''
  const operator = operatorMap.value[iccid]?.operator
  if (!operator) return operatorMap.value[iccid]?.region || ''
  
  if (operator.countries && operator.countries.length > 0) {
    const count = operator.countries.length
    if (count > 1) {
      return t('globalEsim.countriesRegions', { count })
    }
    return operator.countries[0]?.title || operatorMap.value[iccid]?.region || ''
  }
  return operatorMap.value[iccid]?.region || ''
}

const shouldShowCoverageClickable = (item) => {
  const iccid = item?.sims?.[0]?.iccid
  if (!iccid) return false
  const operator = operatorMap.value[iccid]?.operator
  if (operator && operator.countries && operator.countries.length > 1) {
    return true
  }
  return false
}

const handleCoverageClick = (item) => {
  const iccid = item?.sims?.[0]?.iccid
  if (!iccid) return
  const operator = operatorMap.value[iccid]?.operator
  if (operator && operator.countries && operator.countries.length > 1) {
    coverageCountries.value = operator.countries
    showCoverageModal.value = true
  }
}

watch(() => props.ordersData, (newOrdersData) => {
  if (newOrdersData && newOrdersData.length > 0) {
    esimList.value = newOrdersData.map(item => ({ ...item }))
    esimList.value.forEach(item => {
      const iccid = item?.sims?.[0]?.iccid
      if (!iccid) return
      getSimUsage(iccid).then(res => {
        if(res.success){
          const target = esimList.value.find(x => x?.sims?.[0]?.iccid === iccid)
          if (target) target.simUsage = res.data
          // 测试
          // target.simUsage = [
          //   {
          //       "id": 1151833,
          //       "status": "NOT_ACTIVE",
          //       "remaining": 1024,
          //       "activated_at": null,
          //       "expired_at": null,
          //       "finished_at": null,
          //       "package": {
          //           "id": "hongkong-7days-1gb",
          //           "type": "sim",
          //           "price": "1.53",
          //           "net_price": "1.53",
          //           "amount": 1024,
          //           "day": 7,
          //           "is_unlimited": false,
          //           "title": "1 GB - 7 Days",
          //           "data": "1 GB",
          //           "short_info": null
          //       }
          //   }
          // ]
        }
      })
    })
  } else {
    esimList.value = []
  }
}, { immediate: true })

const formatUsage = (simUsage) => {
  if (Array.isArray(simUsage)) {
    let totalRemaining = 0
    let hasUnlimited = false
    
    simUsage.forEach(item => {
      // 如果套餐已过期，不计入剩余流量
      if (item && item.status === 'EXPIRED') return
      if (item && item.remaining !== null && item.remaining !== undefined) {
        if (item.package && item.package.data && 
            (item.package.data.toLowerCase().includes('unlimited') || 
             item.package.data.toLowerCase().includes('无限'))) {
          hasUnlimited = true
        } else {
          totalRemaining += item.remaining
        }
      }
    })
    
    if (hasUnlimited) {
      return t('esim.unlimited')
    }
    
    const gb = totalRemaining / 1024
    if (gb % 1 === 0) {
      return gb + ' GB'
    } else {
      return gb.toFixed(2) + ' GB'
    }
  } else {
    if (!simUsage || simUsage.status === 'EXPIRED' || simUsage.remaining === null || simUsage.remaining === undefined) {
      return '0 GB'
    }
    
    if (simUsage.package && simUsage.package.data && 
        (simUsage.package.data.toLowerCase().includes('unlimited') || 
         simUsage.package.data.toLowerCase().includes('无限'))) {
      return t('esim.unlimited')
    }
    
    const gb = simUsage.remaining / 1024
    if (gb % 1 === 0) {
      return gb + ' GB'
    } else {
      return gb.toFixed(2) + ' GB'
    }
  }
}

const isOperatorDiscontinued = (item) => {
  const iccid = item?.sims?.[0]?.iccid
  if (!iccid) return false
  const operator = operatorMap.value[iccid]?.operator
  if(!operator || !operator.is_active) return false
  return !operator.is_active
}

// 事件处理
const handleRecharge = (item) => {
  // 检查套餐是否已下架
  if (isOperatorDiscontinued(item)) {
    uni.showToast({
      title: t('order.discontinuedCannotTopup'),
      icon: 'none',
      duration: 2000
    })
    return
  }
  console.log('handleRecharge called')
  emit('show-detail', item, true)
}

const handleDetails = (item) => {
  emit('show-detail', item, false)
}

// 处理归档操作（从ESIMDetailModal触发）
const handleArchive = (esim) => {
  emit('archive', esim)
}

const handleBuyNew = () => {
  uni.switchTab({
    url: '/pages/index/index'
  })
}
</script>

<style lang="scss" scoped>
.esim-card {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: max(1.2vh, 0.6rem);
  overflow: visible;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.08);
  margin-bottom: max(2vh, 1rem);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(2vh, 16rpx) max(4vw, 24rpx);
  background: white;
}

.header-left {
  display: flex;
  align-items: center;
  gap: max(1vw, 8rpx);
}

.star-icon {
  font-size: max(2.5vw, 20rpx);
  color: #ff6b35;
}

.package-name {
  font-size: max(2.5vw, 20rpx);
  font-weight: 600;
  color: #1a1a1a;
}

.header-arrow {
  font-size: max(3vw, 24rpx);
  color: #999;
  font-weight: bold;
}

.brand-banner {
  padding: max(1vh, 0.5rem) max(4vw, 24rpx);
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: visible;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: max(1vw, 8rpx);
}

.brand-text {
  font-size: max(4vw, 32rpx);
  font-weight: bold;
  color: white;
  letter-spacing: max(0.5vw, 4rpx);
}

.brand-star {
  font-size: max(3vw, 24rpx);
  color: #ff6b35;
}

.esim-chip {
  backdrop-filter: blur(max(1vw, 8rpx));
  position: relative;
  overflow: visible;
  min-width: max(12vw, 96rpx);
}

.chip-icon {
  width: max(12vw, 6rem);
  height: max(7vw, 3.5rem);
  // position: absolute;
  right: -max(4vw, 32rpx);
  // top: 50%;
  transform: translateY(-35%);
  z-index: 10;
  border-radius: max(1.5vw, 12rpx);
  box-shadow: 0 max(1vw, 8rpx) max(2vh, 16rpx) rgba(0, 0, 0, 0.15);
  // 背景图片
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.esim-details {
  padding: max(1vh, 0.5rem) max(4vw, 24rpx);
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(1.5vh, 12rpx) 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  
  &:last-child {
    border-bottom: none;
  }
}

.detail-left {
  display: flex;
  align-items: center;
  gap: max(1.5vw, 12rpx);
}

.detail-icon {
  font-size: 0.7rem;
  color: #fff;
  font-weight: 600;
}

.detail-icon-img {
  width: 0.7rem;
  height: 0.7rem;
}

.detail-label {
  font-size: 0.7rem;
  color: white;
  font-weight: 500;
}

.detail-value {
  font-size: 0.875rem;
  color: white;
  font-weight: 600;
}

.coverage-value {
  border: 1px dashed #ffffff;
  padding: max(0.2rem, 4rpx) max(0.5rem, 10rpx);
  border-radius: max(0.3rem, 6rpx);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: max(0.875rem, 22rpx);
}

.coverage-value:active {
  background-color: rgba(255, 255, 255, 0.1);
  transform: scale(0.98);
}

.action-buttons {
  display: flex;
  gap: max(2vw, 16rpx);
  padding: max(1vh, 0.5rem) max(4vw, 24rpx);
}

.btn {
  flex: 1;
  padding: max(1vh, 0.5rem) max(3vw, 20rpx);
  border-radius: max(1vh, 0.5rem);
  text-align: center;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.btn-primary {
  background: white;
  border: 2px solid white;
}

.btn-secondary {
  background: transparent;
  border: 2px solid white;
}

.btn-text {
  font-size: max(1.6vw, 0.8rem);
  font-weight: 600;
  color: #0f1b3f;
}

.btn-secondary .btn-text {
  color: white;
}

.btn-disabled {
  background: #ccc !important;
  border-color: #ccc !important;
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-disabled .btn-text {
  color: #999 !important;
}

.buy-new-section {
  background: white;
  border-radius: max(1.2vh, 0.6rem);
  padding: max(1vh, 0.5rem) max(4vw, 24rpx);
  text-align: center;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.08);
  margin-bottom: 4vh;
}

.buy-title {
  display: block;
  font-size: max(2vw, 1rem);
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: max(1vh, 0.5rem);
}

.buy-desc {
  display: block;
  font-size: max(1.6vw, 0.8rem);
  color: #666;
  margin-bottom: max(1vh, 0.5rem);
  line-height: 1.5;
}

.buy-btn {
  background: #333;
  border-radius: max(1vh, 0.5rem);
  padding: max(1.5vh, 0.75rem) max(4vw, 24rpx);
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  &:active {
    transform: scale(0.98);
  }
}

.buy-btn-text {
  font-size: max(3vw, 24rpx);
  font-weight: 600;
  color: white;
}

.no-current-esim {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  // padding: max(8vh, 4rem) max(4vw, 2rem);
  text-align: center;
}

.no-data-image {
  width: max(30vw, 12rem);
  height: max(30vw, 12rem);
  margin-bottom: max(4vh, 2rem);
}

.no-data-text {
  font-size: max(3vw, 1.25rem);
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: max(2vh, 1rem);
}

.no-data-desc {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.5;
  max-width: max(60vw, 24rem);
  margin-bottom: max(4vh, 2rem);
}

/* 响应式设计 */
@media screen and (max-width: 350px) {
  .current-esim {
    padding: 12rpx 16rpx;
  }
  
  .esim-card {
    border-radius: 20rpx;
  }
  
  .brand-banner {
    padding: 20rpx 20rpx;
  }
  
  .esim-details {
    padding: 20rpx 20rpx;
  }
  
  .action-buttons {
    padding: 20rpx 20rpx;
  }
  
  .buy-new-section {
    padding: 24rpx 20rpx;
  }
}

@media screen and (max-height: 700px) {
  .current-esim {
    padding: 12rpx 20rpx;
  }
  
  .esim-card {
    margin-bottom: 24rpx;
  }
  
  .buy-new-section {
    padding: 24rpx 24rpx;
  }
}

/* 加载状态样式 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 4rem) max(4vw, 2rem);
  text-align: center;
}

.loading-spinner {
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  border: 3rpx solid #f3f3f3;
  border-top: 3rpx solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: max(2vh, 1rem);
}

.loading-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style> 