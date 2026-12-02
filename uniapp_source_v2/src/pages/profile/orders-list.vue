<template>
  <view class="orders-list-container">
    <!-- Loading状态 -->
    <view v-if="loading" class="loading-state">
      <view class="loading-spinner">
        <view class="spinner"></view>
      </view>
      <view class="loading-text">{{ t('common.loading') || '加载中...' }}</view>
    </view>
    
    <!-- 有订单时显示订单列表 -->
    <view v-else-if="orders.length > 0" class="orders-list">
      <view 
        v-for="order in orders" 
        :key="order.id" 
        class="order-item"
        @click="handleOrderClick(order)"
      >
        <!-- 订单图标 -->
        <view class="order-icon">
          <view class="icon-background">
            <image v-if="order.image_url" class="icon-image" :src="order.image_url"></image>
            <text v-else class="icon-text">{{ order.iconText }}</text>
            <!-- <view class="status-indicator" :class="order.statusClass"></view> -->
          </view>
        </view>

        <!-- 订单详情 -->
        <view class="order-details">
          <view class="order-title">{{ order.package }}</view>
          <view class="order-duration">{{ order.duration }}</view>
          <view class="order-data">{{ order.dataFormat }}</view>
          <view class="order-date">{{ order.date }}</view>
        </view>

        <!-- 价格和箭头 -->
        <view class="order-action">
          <view class="order-price-wrap">
            <view v-if="order.status === 'pending'" class="status-badge">
              <text>{{ t('order.status.pending') }}</text>
            </view>
            <view v-else-if="order.status === 'canceled' || order.status === 'cancelled'" class="status-badge status-badge--warning">
              <text>{{ t('order.status.cancelled') }}</text>
            </view>
            <view class="order-price">{{ order.priceFormat }}</view>
          </view>
          <view class="order-arrow" @click.stop="handleOrderClick(order)">
            <span class="iconfont icon-arrowright"></span>
          </view>
        </view>
      </view>
    </view>

    <!-- 没有订单时显示空状态 -->
    <view v-else class="empty-state">
      <view class="empty-icon">
        <span class="iconfont icon-order"></span>
      </view>
      <view class="empty-title">{{ t('ordersList.noOrders') }}</view>
      <view class="empty-description">{{ t('ordersList.noOrdersDesc') }}</view>
      <view class="empty-action" @click="goToShop">
        <text class="action-text">{{ t('ordersList.goToShop') }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>

import { t } from '@/utils/i18n.js'

const props = defineProps({
  orders: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['order-click'])

// 处理订单点击
const handleOrderClick = (order) => {
  emit('order-click', order)
}

// 跳转到商店
const goToShop = () => {
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style lang="scss" scoped>
.orders-list-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  height: inherit;
}

// 订单列表样式
.orders-list {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
}

.order-item {
  background: white;
  border-radius: 1rem;
  padding: max(2vh, 1rem) max(1vw, 0.5rem);
  display: flex;
  align-items: center;
  gap: max(2vw, 1rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;
  
  &:active {
    transform: scale(0.98);
    background: #f8f9fa;
  }
}

.order-icon {
  flex-shrink: 0;
}

.icon-background {
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.icon-image {
  width: 100%;
  height: 100%;
  border-radius: 0.5rem;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}

.icon-text {
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
}

.status-indicator {
  position: absolute;
  top: -0.25rem;
  right: -0.25rem;
  width: max(3vw, 1rem);
  height: max(3vw, 1rem);
  border-radius: 50%;
  border: 0.125rem solid white;
  
  &.status-active {
    background: #4CAF50;
  }
  
  &.status-expired {
    background: #ff4757;
  }
}

.order-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.order-title {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a1a;
  line-height: 1.2;
}

.order-duration {
  font-size: 0.875rem;
  color: #666;
  line-height: 1.2;
}

.order-data {
  font-size: 0.875rem;
  color: #666;
  line-height: 1.2;
}

.order-date {
  font-size: 0.875rem;
  color: #999;
  line-height: 1.2;
}

.order-action {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.order-price {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a1a;
}

.order-arrow {
  font-size: 1.25rem;
  color: #999;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 0.25rem;
  transition: all 0.3s ease;
  
  &:active {
    background: #f0f0f0;
    transform: scale(0.95);
  }
}

.order-price-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.status-badge {
  background: #fdecee;
  color: #e53935;
  padding: 0.125rem 0.375rem;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  margin-bottom: 0.25rem;
}

// 取消状态（黄色）
.status-badge--warning {
  background: #fff7e6;
  color: #d48806;
}

// Loading状态样式
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 50vh;
  padding: max(4vh, 2rem);
  text-align: center;
}

.loading-spinner {
  margin-bottom: max(2vh, 1rem);
}

.spinner {
  width: max(4vw, 2rem);
  height: max(4vw, 2rem);
  border: 0.25rem solid #f3f3f3;
  border-top: 0.25rem solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  font-size: 1rem;
  color: #666;
  font-weight: 500;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

// 空状态样式
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: max(4vh, 2rem);
  text-align: center;
}

.empty-icon {
  font-size: max(15vw, 4rem);
  color: #ccc;
  margin-bottom: max(2vh, 1rem);
}

.empty-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: max(1vh, 0.5rem);
}

.empty-description {
  font-size: 0.875rem;
  color: #666;
  margin-bottom: max(3vh, 1.5rem);
}

.empty-action {
  background: linear-gradient(to right, #667eea8a, #764ba2);
  color: white;
  padding: max(0.8vh, 0.4rem) max(4vw, 2rem);
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.action-text {
  color: white;
}

// 响应式设计
@media screen and (max-width: 21.875rem) {
  .order-item {
    padding: 0.75rem 1rem;
    gap: 0.75rem;
  }
  
  .icon-background {
    width: 2.5rem;
    height: 2.5rem;
  }
  
  .order-title {
    font-size: 0.875rem;
  }
  
  .order-duration,
  .order-data,
  .order-date {
    font-size: 0.75rem;
  }
  
  .order-price {
    font-size: 0.875rem;
  }
  
  .spinner {
    width: 2.5rem;
    height: 2.5rem;
    border-width: 0.2rem;
  }
  
  .loading-text {
    font-size: 0.875rem;
  }
}

@media screen and (max-height: 43.75rem) {
  .order-item {
    padding: 0.75rem 1.25rem;
  }
  
  .empty-state {
    padding: 2rem 1.5rem;
    min-height: 40vh;
  }
  
  .loading-state {
    padding: 2rem 1.5rem;
    min-height: 40vh;
  }
}
</style> 