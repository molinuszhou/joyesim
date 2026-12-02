<template>
  <view class="package-list">
    <view class="header-section">
      <text class="section-title">{{ getTitle() }}</text>
      <text class="section-description">{{ getDescription() }}</text>
    </view>
    
    <view class="list-container">
      <view v-show="loading" class="loading-container">
        <view class="loading-spinner"></view>
        <text class="loading-text">{{ t('common.loading') }}</text>
      </view>
      
      <view 
        v-show="!loading"
        class="package-item" 
        v-for="item in packages" 
        :key="item.id"
        @click="handleItemClick(item)"
      >
        <view class="package-flag">
          <image 
            :src="getImageUrl(item)" 
            :alt="item.title"
            class="flag-image"
            mode="aspectFit"
          />
        </view>
        <text class="package-name">{{ item.title }}</text>
        <view class="package-price-container">
          <text class="package-price">{{ formatPrice(item.discount_rate > 0 ? item.discounted_price : item.price) }}</text>
          <image 
            v-if="item.discount_rate > 0"
            src="/static/img/discount.png"
            class="discount-icon"
            mode="aspectFit"
          />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { t } from '@/utils/i18n.js'
import { getCitiesByType } from '@/api/cities.js'

const networkAvailable = ref(true)
const pendingFetch = ref(false)

const props = defineProps({
  type: {
    type: String,
    default: 'popular',
    validator: (value) => ['popular', 'local', 'regional', 'global'].includes(value)
  }
})

const emit = defineEmits(['buy-now', 'show-detail'])

const packages = ref([])
const loading = ref(true)
const loadedTypes = ref(new Set())

const getApiType = () => {
  const typeMap = {
    'popular': 'popular',
    'local': 'all',
    'regional': 'region',
    'global': 'global'
  }
  return typeMap[props.type] || 'popular'
}

const checkNetworkStatus = async () => {
  try {
    const networkInfo = await new Promise((resolve, reject) => {
      uni.getNetworkType({
        success: resolve,
        fail: reject
      })
    })
    
    const isConnected = networkInfo.networkType !== 'none'
    networkAvailable.value = isConnected
    return isConnected
  } catch (error) {
    networkAvailable.value = true
    return true
  }
}

const waitForNetwork = async (maxWaitTime = 10000) => {
  const startTime = Date.now()
  
  while (!networkAvailable.value && (Date.now() - startTime) < maxWaitTime) {
    await new Promise(resolve => setTimeout(resolve, 500))
    await checkNetworkStatus()
  }
  
  return networkAvailable.value
}

const fetchPackages = async (forceLoading = false, retryCount = 0) => {
  const apiType = getApiType()
  const isFirstLoad = !loadedTypes.value.has(apiType)
  const maxRetries = 3
  
  await checkNetworkStatus()
  
  if (forceLoading || isFirstLoad) {
    loading.value = true
  }
  
  try {
    let result = await getCitiesByType(apiType)
    
    if (result.success && result.data && Array.isArray(result.data)) {
      packages.value = result.data
      loadedTypes.value.add(apiType)
      networkAvailable.value = true
      pendingFetch.value = false
    } else {
      packages.value = []
      
      if (result.message && result.message.includes('网络连接失败') && retryCount < maxRetries) {
        networkAvailable.value = false
        pendingFetch.value = true
        
        const waitTime = (retryCount + 1) * 1000
        await new Promise(resolve => setTimeout(resolve, waitTime))
        
        const networkReady = await waitForNetwork(5000)
        if (networkReady) {
          return await fetchPackages(forceLoading, retryCount + 1)
        }
      }
    }
  } catch (error) {
    const isNetworkError = error.errMsg && (
      error.errMsg.includes('网络') || 
      error.errMsg.includes('network') || 
      error.errMsg.includes('-1009') ||
      error.errMsg.includes('abort') ||
      error.errMsg.includes('disconnected')
    )
    
    if (isNetworkError) {
      networkAvailable.value = false
      
      if (retryCount < maxRetries) {
        pendingFetch.value = true
        
        const waitTime = (retryCount + 1) * 1000
        await new Promise(resolve => setTimeout(resolve, waitTime))
        
        const networkReady = await waitForNetwork(5000)
        if (networkReady) {
          return await fetchPackages(forceLoading, retryCount + 1)
        }
      }
    }
    
    packages.value = []
  } finally {
    loading.value = false
    await nextTick()
  }
}

const getImageUrl = (item) => {
  if (props.type === 'global') {
    return '/static/img/world.png'
  }
  if (item.image?.url) {
    return item.image.url
  }
  if (item.image_url) {
    return item.image_url
  }
  return ''
}

const formatPrice = (price) => {
  if (!price) return '$0.00 USD'
  return `$${parseFloat(price).toFixed(2)} USD`
}

const handleItemClick = (item) => {
  if (item.slug) {
    emit('show-detail', item)
  } else {
    emit('buy-now', item)
  }
}

const getTitle = () => {
  const keyMap = {
    'popular': 'home.packageList.popular.title',
    'local': 'home.packageList.local.title',
    'regional': 'home.packageList.regional.title',
    'global': 'home.packageList.global.title'
  }
  return t(keyMap[props.type] || 'home.packageList.popular.title')
}

const getDescription = () => {
  const keyMap = {
    'popular': 'home.packageList.popular.description',
    'local': 'home.packageList.local.description',
    'regional': 'home.packageList.regional.description',
    'global': 'home.packageList.global.description'
  }
  return t(keyMap[props.type] || 'home.packageList.popular.description')
}

const reloadData = async () => {
  await fetchPackages(true)
}

watch(() => props.type, async () => {
  packages.value = []
  loading.value = true
  await nextTick()
  await fetchPackages(true)
}, { immediate: false })

onMounted(async () => {
  uni.onNetworkStatusChange((res) => {
    networkAvailable.value = res.isConnected
    
    if (res.isConnected && pendingFetch.value) {
      pendingFetch.value = false
      fetchPackages(true)
    }
  })
  
  uni.$on('languageInitialized', async (locale) => {
    await new Promise(resolve => setTimeout(resolve, 1500))
    loading.value = true
    await nextTick()
    await fetchPackages(true)
  })
  
  uni.$on('localeChanged', async (locale) => {
    await fetchPackages(true)
  })
  
  const currentLocale = uni.getStorageSync('locale')
  
  if (currentLocale) {
    loading.value = true
    await nextTick()
    await fetchPackages(true)
  } else {
    loading.value = true
  }
})

onUnmounted(() => {
  uni.$off('localeChanged')
  uni.$off('languageInitialized')
  uni.offNetworkStatusChange(() => {})
})

defineExpose({
  reloadData
})
</script>

<style lang="scss" scoped>
.package-list {
  width: 100%;
  margin-bottom: max(2vh, 16rpx);
  min-height: 0;
  overflow: visible;
  margin-top: max(2vh, 16rpx);
}

.header-section {
  padding: 0 max(4vw, 24rpx);
  margin-bottom: max(2vh, 16rpx);
}

.section-title {
  display: block;
  font-size: max(1.5rem, 36rpx);
  font-weight: 700;
  color: #1a1a1a;
  line-height: 1.3;
  margin-bottom: max(1vh, 8rpx);
  letter-spacing: 0.5rpx;
}

.section-description {
  display: block;
  font-size: max(0.875rem, 26rpx);
  color: #1a1a1a;
  line-height: 1.5;
  font-weight: 400;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 60rpx) 0;
  gap: max(2vh, 16rpx);
  min-height: max(40vh, 300rpx);
}

.loading-spinner {
  width: max(3vw, 24rpx);
  height: max(3vw, 24rpx);
  border: 3rpx solid #f3f3f3;
  border-top: 3rpx solid #007aff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  font-size: max(0.875rem, 22rpx);
  color: #666;
  font-weight: 500;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.list-container {
  padding: 0 max(4vw, 24rpx);
  display: flex;
  flex-direction: column;
  gap: max(1vh, 8rpx);
  min-height: 0;
  overflow: visible;
  position: relative;
  min-height: max(40vh, 300rpx);
}

.package-item {
  background: white;
  border-radius: 16rpx;
  padding: max(2vh, 16rpx) max(3vw, 24rpx);
  display: flex;
  align-items: center;
  gap: max(2vw, 16rpx);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;
  
  &:active {
    background: #f8f8f8;
    transform: scale(0.98);
  }
}

.package-flag {
  min-width: max(2rem, 48rpx);
  height: max(1.5rem, 36rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4rpx;
  overflow: hidden;
}

.flag-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.package-name {
  flex: 1;
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
  letter-spacing: 0.5rpx;
}

.package-price-container {
  display: flex;
  align-items: center;
  gap: max(0.5vw, 4rpx);
  white-space: nowrap;
}

.package-price {
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
}

.discount-icon {
  width: max(1.2rem, 24rpx);
  height: max(1.2rem, 24rpx);
  flex-shrink: 0;
}
</style>
