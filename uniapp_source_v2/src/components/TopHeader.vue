<template>
  <view class="top-header">
    <view class="logo-section">
      <view class="logo">
        <image 
          src="/static/img/logo.png" 
          class="logo-image" 
          mode="aspectFit"
          @error="handleLogoError"
        />
      </view>
      <!-- <text class="app-name">JoyeSIM</text> -->
      <text class="app-name">{{ displayName }}</text>
    </view>
    <view class="balance">
      <!-- <text class="balance-label">Airmoney:</text>
      <text class="balance-amount">USD$0.00</text> -->
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { getUserInfo, checkLoginStatus } from '@/api/auth.js'

// 处理logo加载错误
const handleLogoError = (e) => {
  console.error('Logo图片加载失败:', e)
  // 可以在这里添加备用方案，比如显示默认文字
}

// 用户信息响应式状态
const userInfo = ref(null)
const isLoggedIn = ref(false)

// 显示名称计算属性
const displayName = computed(() => {
  try {
    if (userInfo.value && userInfo.value.username) {
      return userInfo.value.username
    }
  } catch (error) {
    console.log('获取用户信息失败:', error)
  }
  return 'JoyeSIM'
})

// 更新用户信息
const updateUserInfo = () => {
  try {
    const loginStatus = checkLoginStatus()
    isLoggedIn.value = loginStatus
    
    if (loginStatus) {
      const info = getUserInfo()
      userInfo.value = info
      console.log('TopHeader更新用户信息:', info)
    } else {
      userInfo.value = null
      console.log('TopHeader清除用户信息')
    }
  } catch (error) {
    console.error('TopHeader更新用户信息失败:', error)
    userInfo.value = null
    isLoggedIn.value = false
  }
}

// 监听登录状态变化
onMounted(() => {
  // 初始化时更新用户信息
  updateUserInfo()
  
  // 监听登录状态变化事件
  uni.$on('loginStatusChanged', () => {
    console.log('TopHeader收到登录状态变化事件')
    // 延迟一点时间确保token已经更新
    setTimeout(() => {
      updateUserInfo()
    }, 100)
  })
})

onUnmounted(() => {
  uni.$off('loginStatusChanged')
})
</script>

<style lang="scss" scoped>
.top-header {
  background: white;
  padding: max(2vh, 16rpx) max(4vw, 24rpx);
  display: flex;
  justify-content: space-between;
  align-items: end;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
  z-index: 1;
  position: sticky;
  top: 0;
  min-height: max(8vh, 60rpx);
}

.logo-section {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.logo {
  width: min(8vw, 48rpx);
  height: min(8vw, 48rpx);
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.logo-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.app-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1a1a1a;
}

.balance {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.balance-label {
  font-size: 16rpx;
  color: #666;
}

.balance-amount {
  font-size: 20rpx;
  font-weight: 600;
  color: #1a1a1a;
}

@media screen and (max-width: 350px) {
  .top-header {
    padding: 12rpx 16rpx;
    min-height: 50rpx;
  }
  
  .logo {
    width: 40rpx;
    height: 40rpx;
  }
  
  .app-name {
    font-size: 24rpx;
  }
  
  .balance-amount {
    font-size: 18rpx;
  }
}

@media screen and (max-height: 700px) {
  .top-header {
    padding: 12rpx 20rpx;
    min-height: 50rpx;
  }
}
</style> 