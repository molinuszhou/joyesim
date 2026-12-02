<template>
  <view class="order-detail-container">
    <!-- 订单信息区域 -->
    <view class="order-info-section">
      <view class="order-info-card">
        <view class="order-item">
          <text class="order-label">{{ t('order.orderId') }}</text>
          <text class="order-value">{{ orderId }}</text>
        </view>
        <view class="order-separator"></view>
        <view class="order-item">
          <text class="order-label">{{ t('order.orderDate') }}</text>
          <text class="order-value">{{ orderDate }}</text>
        </view>
        <view class="order-separator"></view>
        <view class="order-item">
          <text class="order-label">{{ t('order.status') }}</text>
          <text class="order-value">{{ t('order.status.' + orderStatus) }}</text>
        </view>
        <view class="order-separator"></view>
        <!-- <view class="view-receipt-btn" @click="handleViewReceipt">
          <text class="receipt-text">{{ t('order.viewReceipt') }}</text>
        </view> -->
      </view>
    </view>

    <!-- eSIM卡片区域 -->
    <view class="esim-card-section">
      <view class="esim-card">
        <view class="brand-banner" v-if="operatorData?.operator">
          <view class="brand-logo">
            <text class="brand-text">{{ operatorData?.operator?.title }}</text>
            <view v-if="isPackageDiscontinued" class="discontinued-badge">
              <text class="discontinued-text">{{ t('order.discontinued') }}</text>
            </view>
            <!-- <view class="brand-star iconfont icon-star"></view> -->
          </view>
          <view class="esim-chip">
             <div class="chip-icon" :style="{ backgroundImage: `url(${operatorData?.operator?.image_url})`,
                backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center'
              }">
              </div>
          </view>
        </view>
        
        <view class="esim-details">
          <!-- <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-star"></text>
              <text class="detail-label">{{ t('esim.welcomePackage') }}</text>
            </view>
            <text class="detail-value">{{ order.packageName }}</text>
          </view> -->
          
          <view class="detail-row">
            <view class="detail-left">
              <image class="detail-icon detail-icon-img" src="/static/img/ICCID.svg"></image>
              <text class="detail-label">ICCID</text>
            </view>
            <text class="detail-value">{{ iccid }}</text>
          </view>
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-banbengengxin"></text>
              <text class="detail-label">{{ t('esim.coverage') }}</text>
            </view>
            <text class="detail-value">{{ operatorData?.region }}</text>
          </view>
          
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-a-shangchuanxiazai"></text>
              <text class="detail-label">{{ t('esim.data') }}</text>
            </view>
            <text class="detail-value">{{ dataAmount }}</text>
          </view>
          
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-youxiaoqi"></text>
              <text class="detail-label">{{ t('esim.validity') }}</text>
            </view>
            <text class="detail-value">{{ validity + ' ' + t('common.day') }}</text>
          </view>
          
          <view class="detail-row">
            <view class="detail-left">
              <text class="detail-icon iconfont icon-taocan"></text>
              <text class="detail-label">{{ t('order.price') }}</text>
            </view>
            <text class="detail-value">{{ priceFormat }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 付款明细区域 -->
    <view class="payment-section">
      <view class="payment-title">{{ t('order.paymentDetails') }}</view>
      <view class="payment-item">
        <view class="payment-label">{{ t('order.total') }}</view>
        <view class="payment-value">{{ priceFormat }}</view>
      </view>
    </view>

    <!-- 操作按钮区域 -->
    <view class="actions-section">
      <view v-if="orderStatus === 'pending'" class="pending-actions">
        <view class="pay-button" @click="handleGoToPay">
          <text class="pay-text">{{ t('order.goToPay') }}</text>
        </view>
        <view class="cancel-button" @click="handleCancelOrder">
          <text class="cancel-text">{{ t('order.cancelOrder') }}</text>
        </view>
      </view>
      <view v-else class="delete-section">
        <view class="delete-button" @click="handleDeleteOrder">
          <text class="delete-text">{{ t('order.deleteOrderDetail') }}</text>
        </view>
      </view>
    </view>


  </view>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { getOperatorESIM , getOperatorPackages} from '@/api/package.js'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"

import { updateOrderStatus, ORDER_STATUS } from '@/api/order.js'

const props = defineProps({
  order: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['view-receipt', 'delete-order', 'go-to-pay'])
const operatorData = ref({})
const currentStatus = ref((props.order.status || '').toLowerCase())

// 响应式计算订单相关数据
const orderData = computed(() => props.order)

// 响应式计算订单状态
const orderStatus = computed(() => {
  return (props.order?.status || '').toLowerCase()
})

// 响应式计算订单ID
const orderId = computed(() => {
  return props.order?.orderId || props.order?.id || '-'
})

// 响应式计算订单日期
const orderDate = computed(() => {
  return props.order?.orderDate || props.order?.created_at || '-'
})

// 响应式计算价格格式
const priceFormat = computed(() => {
  return props.order?.priceFormat || props.order?.price || '-'
})

// 响应式计算数据量
const dataAmount = computed(() => {
  return props.order?.data || '-'
})

// 响应式计算有效期
const validity = computed(() => {
  return props.order?.validity || '-'
})

// 响应式计算ICCID
const iccid = computed(() => {
  return props.order?.sims?.[0]?.iccid || props.order?.iccid || '-'
})

// 套餐是否已下架
const isPackageDiscontinued = computed(() => {
  return props.order?.package_is_active === false
})

// 监听props.order的变化，更新currentStatus
watch(() => props.order, (newOrder) => {
  if (newOrder && newOrder.status) {
    currentStatus.value = newOrder.status.toLowerCase()
    
    // 如果订单的package_id发生变化，重新获取operatorData
    if (newOrder.package_id && newOrder.package_id !== operatorData.value?.operator?.id) {
      loadOperatorData(newOrder.package_id)
    }
  }
}, { deep: true, immediate: true })


// 处理查看收据
const handleViewReceipt = () => {
  emit('view-receipt', props.order)
}

// 处理删除订单
const handleDeleteOrder = () => {
  uni.showModal({
    title: t('order.deleteConfirm'),
    content: t('order.deleteOrderDetailConfirm'),
    confirmText: t('common.confirm'),
    cancelText: t('common.cancel'),
    success: (res) => {
      if (res.confirm) {
        emit('delete-order', props.order)
      }
    }
  })
}

// 处理取消订单（待支付）
const handleCancelOrder = async () => {
  try {
    const res = await updateOrderStatus(props.order.id, ORDER_STATUS.CANCELLED, props.order.type)
    if (res && res.success !== false) {
      currentStatus.value = ORDER_STATUS.CANCELLED
      uni.showToast({ title: t('order.status.cancelled'), icon: 'success' })
    } else {
      uni.showToast({ title: t('common.operationFailed') || '操作失败', icon: 'error' })
    }
  } catch (e) {
    uni.showToast({ title: t('common.operationFailed') || '操作失败', icon: 'error' })
  }
}

// 去支付（待支付）
const handleGoToPay = async () => {
  if (!operatorData.value?.operator) {
    uni.showToast({ title: t('common.loading') || '加载中，请稍候', icon: 'none' })
    return
  }
  const operator = operatorData.value.operator
  if(!props.order.type || (props.order.type && props.order.type == 'sim')){
    const response = await getOperatorPackages(operator.id, 'sim')
    // operator.packages.push(...response.data)
    operator.packages = response.data
  }
  const packages = operator.packages || []
  const matchedPackage = packages.find(p => p.package_id === props.order.package_id)

  const purchaseProductData = {
    operator,
    id: matchedPackage ? matchedPackage.id : undefined,
    price: props.order?.price || (matchedPackage ? matchedPackage.price : ''),
    data: props.order?.data,
    validity: props.order?.validity,
    text: props.order?.text,
    voice: props.order?.voice,
    orderId: props.order?.id,
    iccid: props.order?.iccid
  }
  
  // 通过emit向父组件传递数据
  emit('go-to-pay', purchaseProductData)
}

// 加载运营商数据
async function loadOperatorData(packageId) {
  if (!packageId) return
  
  try {
    console.log('加载运营商数据:', packageId)
    const res = await getOperatorESIM(packageId)
    if (res.success) {
      const data = res.data
      let region = ''
      if (data.countries && data.countries.length > 1) {
        region = t('regionPackage.countriesRegions', { count: data.countries.length })
      } else if (data.countries && data.countries.length === 1) {
        region = data.countries[0].title
      }
      operatorData.value = {
        coverages: data.coverages,
        operator: data,
        region
      }
    }
  } catch (error) {
    console.error('加载运营商数据失败:', error)
  }
}

</script>

<style lang="scss" scoped>
.order-detail-container {
  display: flex;
  flex-direction: column;
  gap: max(2vh, 1rem);
  // padding: 0 0 max(2vh, 1rem);
  height: 100%;
  overflow-y: auto;
}

// 订单信息区域
.order-info-section {
  background: white;
  border-radius: max(1.2vh, 0.6rem);
  padding: max(2vh, 1rem) max(3vw, 1.25rem);
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.08);
}

.order-info-card {
  display: flex;
  flex-direction: column;
}

.order-item {
  display: flex;
  flex-direction: column;
  gap: max(0.5vh, 0.25rem);
}

.order-label {
  font-size: max(1.6vw, 0.8rem);
  color: #1a1a1a;
  font-weight: 500;
}

.order-value {
  font-size: max(1.8vw, 0.9rem);
  color: #1a1a1a;
  line-height: 1.4;
}

.order-separator {
  height: 1px;
  background: #eee;
  margin: max(1vh, 0.5rem) 0;
}

.view-receipt-btn {
  align-self: center;
  border: 1px solid #ddd;
  border-radius: max(1vh, 0.5rem);
  padding: max(1vh, 0.5rem) max(4vw, 2rem);
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  &:active {
    transform: scale(0.98);
  }
}

.receipt-text {
  font-size: max(1.6vw, 0.8rem);
  color: white;
  font-weight: 500;
}

// eSIM卡片区域
.esim-card-section {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.5411764706) 0%, #764ba2 100%);
  border-radius: max(1vh, 0.5rem);
  padding: 0 max(1vh, 0.5rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
}

.esim-card {
  border-radius: 1rem;
  color: white;
  position: relative;
  overflow: hidden;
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

.discontinued-badge {
  background: #6b6b6b;
  border: 1px solid #ccc;
  border-radius: max(0.5vw, 0.25rem);
  padding: max(0.5vh, 0.25rem) max(1vw, 0.5rem);
  margin-left: max(1.5vw, 0.75rem);
  display: flex;
  align-items: center;
  justify-content: center;
}

.discontinued-text {
  font-size: max(2.5vw, 0.625rem);
  color: #fff;
  font-weight: 600;
  white-space: nowrap;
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
  padding: max(1vh, 0.5rem) 0;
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

// 付款明细区域
.payment-section {
  background: white;
  border-radius: max(1vh, 0.5rem);
  padding: max(2vh, 1rem) max(3vw, 1.25rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
}

.payment-title {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: max(1.5vh, 0.75rem);
}

.payment-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.payment-label {
  font-size: 0.875rem;
  color: #1a1a1a;
}

.payment-value {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1a1a1a;
}

// 操作按钮区域
.actions-section {
  border-radius: 0.5rem;
  // margin-bottom: max(2vh, 1rem);
}

.pending-actions {
  display: flex;
  gap: max(2vw, 0.5rem);
}

.pay-button {
  flex: 1;
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: 0.5rem;
  padding: max(1.5vh, 0.75rem);
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.pay-text {
  color: white;
  font-size: 1rem;
  font-weight: 500;
}

.cancel-button {
  flex: 1;
  background: #ffffff;
  border: 1px solid #ddd;
  border-radius: 0.5rem;
  padding: max(1.5vh, 0.75rem);
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.cancel-text {
  color: #1a1a1a;
  font-size: 1rem;
  font-weight: 500;
}

// 删除按钮区域（非待支付）
.delete-section {
  border-radius: 0.5rem;
}

.delete-button {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: 0.5rem;
  padding: max(1.5vh, 0.75rem);
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.delete-text {
  color: white;
  font-size: 1rem;
  font-weight: 500;
}

// 响应式设计
@media screen and (max-width: 21.875rem) {
  .order-detail-container {
    // padding: 0.75rem;
    gap: 0.75rem;
  }
  
  .esim-card {
    padding: 1rem;
  }
  
  .card-title {
    font-size: 1.25rem;
  }
  
  .card-content {
    gap: 0.5rem;
  }
  
  .card-item {
    gap: 0.5rem;
  }
  
  .item-label,
  .item-value {
    font-size: 0.75rem;
  }
}

@media screen and (max-height: 43.75rem) {
  .order-detail-container {
    // padding: 0.75rem 1rem;
    gap: 0.75rem;
  }
  
  .esim-card {
    padding: 1rem 1.25rem;
  }
  
  .card-content {
    gap: 0.5rem;
  }
}
</style> 