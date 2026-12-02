<template>
  <view class="bottom-nav">
    <view 
      class="nav-item" 
      :class="{ active: currentPage === 'shop' }"
      @click="handleNavigation('shop')"
    >
      <!-- <text class="nav-icon">🛍️</text> -->
      <!-- <ShoppingBag /> -->
      <span class="iconfont icon-shopping-bag"></span>
      <text class="nav-text">{{ t('nav.shop') }}</text>
    </view>
    <view 
      class="nav-item" 
      :class="{ active: currentPage === 'myesim' }"
      @click="handleNavigation('myesim')"
    >
      <!-- <text class="nav-icon">📱</text> -->
      <!-- <CreditCard/> -->
      <span class="iconfont icon-card"></span>
      <text class="nav-text">{{ t('nav.myEsim') }}</text>
    </view>
    <view 
      class="nav-item" 
      :class="{ active: currentPage === 'profile' }"
      @click="handleNavigation('profile')"
    >
      <!-- <text class="nav-icon">👤</text> -->
      <!-- <User /> -->
      <span class="iconfont icon-user"></span>
      <text class="nav-text">{{ t('nav.profile') }}</text>
    </view>
  </view>
</template>

<script setup>

import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
// import {ShoppingBag,CreditCard,User } from "@element-plus/icons-vue"

const props = defineProps({
  currentPage: {
    type: String,
    required: true,
    default: 'shop'
  }
})

const emit = defineEmits(['navigate'])

const handleNavigation = (page) => {
  if (page !== props.currentPage) {
    emit('navigate', page)
  }
}
</script>

<style lang="scss" scoped>
.bottom-nav {
  position: fixed;
  bottom: 0 !important;
  left: 0;
  right: 0;
  background: white;
  padding: max(1vh, 8rpx) 0;
  display: flex;
  justify-content: space-around;
  align-items: center;
  box-shadow: 0 -2rpx 8rpx rgba(0, 0, 0, 0.1);
  z-index: 1000;
  border-top: 1rpx solid #f0f0f0;
  min-height: max(8vh, 60rpx);
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  padding: max(1vh, 8rpx) max(2vw, 12rpx);
  border-radius: 12rpx;
  transition: all 0.3s ease;
  cursor: pointer;
  
  &.active {
    background: rgba(102, 126, 234, 0.1);
    .nav-icon, .nav-text, svg,span {
      // 按钮颜色与主题色一致,并设置渐变颜色
      color: #725ab8;
    }
  }
  .nav-text {
    font-weight: 600;
    font-size: .725rem;
  }
  svg{
    width: 1.25rem;
    height: 1.25rem;
  }
  
  &:active {
    transform: scale(0.95);
  }
}

.nav-icon {
  font-size: 24rpx;
  color: #999;
  transition: color 0.3s ease;
}

.nav-text {
  font-size: 14rpx;
  color: #434343;
  font-weight: 500;
  transition: color 0.3s ease;
}

@media screen and (max-width: 350px) {
  .bottom-nav {
    padding: 6rpx 0;
  }
  
  .nav-item {
    padding: 6rpx 8rpx;
  }
  
  .nav-icon {
    font-size: 20rpx;
  }
  
  .nav-text {
    font-size: 12rpx;
  }
}

@media screen and (max-height: 700px) {
  .bottom-nav {
    padding: 6rpx 0;
  }
  
  .nav-item {
    padding: 6rpx 10rpx;
  }
}
</style> 