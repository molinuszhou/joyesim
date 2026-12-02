<template>
  <view class="archived-esim">
    <!-- 加载状态 -->
    <view v-if="loading" class="loading-container">
      <view class="loading-spinner"></view>
      <text class="loading-text">{{ t('common.loading') }}</text>
    </view>
    
    <!-- 有归档eSIM数据时显示 -->
    <view v-else-if="archivedEsimList && archivedEsimList.length > 0" class="archived-esim-list">
      <view 
        class="archived-esim-card"
        v-for="(esim, index) in archivedEsimList"
        :key="esim.sims && esim.sims[0] ? esim.sims[0].iccid : index"
        @click="handleViewDetails(esim)"
      >
        <!-- 品牌横幅 -->
        <view class="brand-banner" v-if="operatorMap[esim?.sims[0]?.iccid]">
          <view class="brand-logo">
            <text class="brand-text">{{ operatorMap[esim?.sims[0]?.iccid]?.title }}</text>
            <!-- <view class="brand-star iconfont icon-star"></view> -->
          </view>
          <view class="esim-chip">
            <div class="chip-icon" :style="{ backgroundImage: `url(${operatorMap[esim?.sims[0]?.iccid]?.image_url})`,
              backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center'
              }"></div>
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
            <text class="detail-value">{{ esim?.sims[0]?.iccid }}</text>
          </view>

          <!-- 覆盖范围 -->
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-banbengengxin"></text>
              <text class="detail-label">{{ t('esim.coverage') }}</text>
            </view>
            <text class="detail-value">{{ operatorMap[esim?.sims[0]?.iccid]?.region }}</text>
          </view>

          <!-- 剩余数据 -->
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-a-shangchuanxiazai"></text>
              <text class="detail-label">{{ t('esim.remainingData') }}</text>
            </view>
            <text class="detail-value">{{ formatUsage(esim?.simUsage) }}</text>
          </view>
        </view>

        <!-- 操作按钮 -->
        <view class="action-buttons">
          <view 
            class="btn btn-primary" 
            :class="{ 'btn-disabled': isOperatorDiscontinued(esim) }"
            @click.stop="handleRecharge(esim)"
          >
            <text class="btn-text">{{ t('esim.recharge') }}</text>
          </view>
          <view class="btn btn-secondary" @click.stop="handleViewDetails(esim)">
            <text class="btn-text">{{ t('esim.details') }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 没有归档eSIM数据时显示 -->
    <view v-else class="no-archived-esim">
      <image 
        class="no-data-image" 
        src="/static/img/use-your-free-credit.svg" 
        mode="aspectFit"
      ></image>
      <text class="no-data-text">{{ t('archivedEsim.noArchivedEsim') }}</text>
      <text class="no-data-desc">{{ t('archivedEsim.noArchivedEsimDesc') }}</text>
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
</template>

<script setup>
import { ref, onMounted, watch, computed, reactive } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import { getOperatorESIM } from '@/api/package.js'
import { getSimUsage } from '@/api/order.js'

// 定义props
const props = defineProps({
  ordersData: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

// 定义emit事件
const emit = defineEmits(['restore', 'show-detail'])

// 响应式数据
const archivedEsimList = ref([])
const operatorMap = reactive({})

// 监听订单数据变化
watch(() => props.ordersData, (newOrdersData) => {
  if(newOrdersData && newOrdersData.length > 0){
    // 本地拷贝，避免直接修改props
    archivedEsimList.value = newOrdersData.map(item => ({ ...item }))
    // 为每个订单加载运营商与用量
    archivedEsimList.value.forEach(item => {
      const iccid = item?.sims?.[0]?.iccid
      if (!iccid) return
      getOperatorESIM(item.package_id).then(res => {
        if(res.success){
          const data = res.data
          let region = ''
          if(data.countries && data.countries.length > 1){
            region = t('regionPackage.countriesRegions', { count: data.countries.length })
          }else if(data.countries && data.countries.length == 1){
            region = data.countries[0].title
          }
          operatorMap[iccid] = {
            ...data,
            coverages: data.coverages,
            data: data.data,
            text: data.text,
            voice: data.voice,
            operator: data,
            region
          }
        }
      })
      getSimUsage(iccid).then(res => {
        if(res.success){
          // 回填到本地列表中的对应项
          const target = archivedEsimList.value.find(x => x?.sims?.[0]?.iccid === iccid)
          if (target) target.simUsage = res.data
        }
      })
    })
  } else {
    archivedEsimList.value = []
  }
}, { immediate: true })

const formatUsage = (simUsage) => {
  if (Array.isArray(simUsage)) {
    let totalRemaining = 0
    let hasUnlimited = false
    
    simUsage.forEach(item => {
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
    if (!simUsage || simUsage.remaining === null || simUsage.remaining === undefined) {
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

const isOperatorDiscontinued = (esim) => {
  const iccid = esim?.sims?.[0]?.iccid
  if (!iccid) return false
  const operator = operatorMap[iccid]?.operator
  if(!operator || !operator.is_active) return false
  return !operator.is_active
}

// 事件处理
const handleRecharge = (esim) => {
  // 检查套餐是否已下架
  if (isOperatorDiscontinued(esim)) {
    uni.showToast({
      title: t('order.discontinuedCannotTopup'),
      icon: 'none',
      duration: 2000
    })
    return
  }
  console.log('handleRecharge called')
  emit('show-detail', esim, true)
}

// 事件处理
const handleViewDetails = (esim) => {
  emit('show-detail', esim, false)
}

// 处理恢复操作（从ESIMDetailModal触发）
const handleRestore = (esim) => {
  emit('restore', esim)
}

const handleBuyNew = () => {
  uni.switchTab({
    url: '/pages/index/index'
  })
}

// 组件挂载时获取数据
// onMounted(() => {
//   fetchArchivedESIMData()
// })
</script>

<style lang="scss" scoped>
.archived-esim {
  /* 移除padding，因为父容器已经有padding */
  margin-bottom: max(4vh, 2rem);
}

.archived-esim-list {
  display: flex;
  flex-direction: column;
  gap: max(2vh, 1rem);
  margin-bottom: max(1vh, 0.5rem);
}

.archived-esim-card {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: max(1.2vh, 0.6rem);
  overflow: visible;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.08);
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
  right: -max(4vw, 32rpx);
  transform: translateY(-35%);
  z-index: 10;
  border-radius: max(1.5vw, 12rpx);
  box-shadow: 0 max(1vw, 8rpx) max(2vh, 16rpx) rgba(0, 0, 0, 0.15);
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

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 4rem) max(4vw, 2rem);
  text-align: center;
}

.loading-spinner {
  width: max(10vw, 4rem);
  height: max(10vw, 4rem);
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: max(2vh, 1rem);
}

.loading-text {
  font-size: max(2vw, 1rem);
  color: #666;
}

.no-archived-esim {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  // padding: max(8vh, 4rem) max(4vw, 2rem);
  text-align: center;
  margin-bottom: max(1vh, 0.5rem);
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
}

.buy-new-section {
  background: white;
  border-radius: max(1.2vh, 0.6rem);
  padding: max(1vh, 0.5rem) max(4vw, 24rpx);
  text-align: center;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.08);
  // margin-top: max(2vh, 1rem);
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

/* 响应式设计 */
@media screen and (max-width: 350px) {
  .archived-esim {
    padding: 12rpx 16rpx;
  }
  
  .archived-esim-card {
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
  .archived-esim {
    padding: 12rpx 20rpx;
  }
  
  .archived-esim-card {
    margin-bottom: 24rpx;
  }
  
  .buy-new-section {
    padding: 24rpx 24rpx;
  }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style> 