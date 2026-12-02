<template>
  <view class="regional-esim">
    <!-- 地区标题 -->
    <view class="section-title">
      <text class="title-text">{{ t('regionalEsim.region') }}</text>
    </view>
    
    <!-- 加载状态 -->
    <view v-if="loading" class="loading-container">
      <view class="loading-spinner"></view>
      <text class="loading-text">{{ t('common.loading') }}</text>
    </view>
    
    <!-- 地区列表 -->
    <view v-else class="region-list">
      <view 
        class="region-item" 
        v-for="region in regions" 
        :key="region.id"
      >
        <view class="region-row" @click="toggleDetails(region.id)">
          <view class="region-flag">
            <image 
              :src="region.image.url" 
              :alt="region.title"
              class="region-flag-image"
              mode="aspectFit"
            />
          </view>
          <text class="region-name">{{ region.title }}</text>
          <view class="arrow-container">
            <!-- <ArrowRight v-if="!expandedRegions.includes(region.id)" class="arrow-icon" />
            <ArrowDown v-else class="arrow-icon" /> -->
            <span v-if="!expandedRegions.includes(region.id)" class="iconfont icon-arrowright arrow-icon"></span>
            <span v-else class="iconfont icon-arrow-down arrow-icon"></span>
          </view>
        </view>
        <!-- 详情展开区域 -->
        <view v-if="expandedRegions.includes(region.id)" class="details-container">
          <!-- Loading状态 -->
          <view v-if="expandingRegions.has(region.id)" class="details-loading">
            <view class="loading-spinner"></view>
            <text class="loading-text">{{ t('common.loading') }}</text>
          </view>
          <!-- RegionPackageSwiper组件始终存在，但通过loading状态控制显示 -->
          <RegionPackageSwiper 
            v-show="!expandingRegions.has(region.id)"
            :operators="regionIdData[region.id] || []" 
            @showCoverage="handleShowCoverage"
            @showBuyNow="handleShowBuyNow"
          />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { t } from '@/utils/i18n.js'
import {getRegionCities} from '@/api/cities.js'
import { queryOperators } from '@/api/package.js'
// import {ArrowRight,ArrowDown} from "@element-plus/icons-vue"
import "@/static/fonts/iconfont.css"
import RegionPackageSwiper from './RegionPackageSwiper.vue'

const regions = ref([])
const expandedRegions = ref([])
const loading = ref(false)
const regionIdData = ref({}) // 改为对象，以regionId为key
const expandingRegions = ref(new Set()) // 存储正在展开的区域ID

// 接收父组件传递的状态
const props = defineProps({
  savedState: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['showCoverage', 'showBuyNow'])

// 获取区域城市数据
const fetchRegionCities = async () => {
  loading.value = true
  try {
    const response = await getRegionCities()
    if (response.success) {
      regions.value = response.data
    } else {
      console.error('获取区域城市失败:', response.message)
      regions.value = []
    }
  } catch (error) {
    console.error('获取区域城市异常:', error)
    regions.value = []
  } finally {
    loading.value = false
  }
}


// 切换详情展开
const toggleDetails = async (regionId) => {
  const index = expandedRegions.value.indexOf(regionId)
  if (index > -1) {
    expandedRegions.value.splice(index, 1)
  } else {
    // 立即展开详情区域
    expandedRegions.value.push(regionId)
    
    // 获取该地区的套餐数据
    const region = regions.value.find(r => r.id === regionId)
    if (region && region.slug) {
      // 设置loading状态
      expandingRegions.value.add(regionId)
      
      try {
        const response = await queryOperators(region.slug)
        if (response.success && response.data && response.data.length > 0) {
          // 以regionId为key存储数据
          regionIdData.value[regionId] = [...response.data]
        } else {
          regionIdData.value[regionId] = []
        }
      } catch (error) {
        regionIdData.value[regionId] = []
      } finally {
        // 清除loading状态
        expandingRegions.value.delete(regionId)
      }
    }
  }
}

// 处理显示覆盖范围
const handleShowCoverage = (countries) => {
  emit('showCoverage', countries)
}

const handleShowBuyNow = (card, topups, allPackages, currentIndex, packageType) => {
  emit('showBuyNow', card, topups, allPackages, currentIndex, packageType)
}

// 将选中的区域移动到列表第一个位置
const moveRegionToFirst = (selectedRegion) => {
  
  // 从当前列表中移除选中的区域
  const currentIndex = regions.value.findIndex(r => r.id === selectedRegion.id)
  if (currentIndex > -1) {
    regions.value.splice(currentIndex, 1)
  }
  
  // 将选中的区域添加到列表开头
  regions.value.unshift(selectedRegion)
  
}

// 重新加载已展开区域的数据
const reloadExpandedRegionsData = async () => {
  await nextTick()
  
  // 等待一段时间确保所有组件都已渲染完成
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // 为每个已展开的区域重新加载数据
  for (const regionId of expandedRegions.value) {
    const region = regions.value.find(r => r.id === regionId)
    if (region && region.slug) {
      try {
        const response = await queryOperators(region.slug)
        if (response.success && response.data && response.data.length > 0) {
          regionIdData.value[regionId] = [...response.data]
        } else {
          regionIdData.value[regionId] = []
        }
      } catch (error) {
        regionIdData.value[regionId] = []
      }
    }
  }
}

// 页面加载时获取数据
onMounted(() => {
  fetchRegionCities()
})

// 重新加载数据
const reloadData = async () => {
  try {
    // 重新获取区域城市数据
    await fetchRegionCities()
    // 重新加载已展开区域的数据
    await reloadExpandedRegionsData()
  } catch (error) {
    console.error('重新加载RegionalESIM数据失败:', error)
  }
}

// 暴露方法给父组件
defineExpose({
  toggleDetails,
  reloadData,
  // 获取当前状态
  getCurrentState: () => ({
    expandedRegions: expandedRegions.value
  }),
  // 设置状态
  setState: async (state) => {
    // 先清空当前展开状态
    expandedRegions.value = []
    await nextTick()
    
    // 等待组件重新渲染
    await nextTick()
    
    // 重新展开之前展开的区域
    if (state.expandedRegions) {
      for (const regionId of state.expandedRegions) {
        const region = regions.value.find(r => r.id === regionId)
        if (region) {
          expandedRegions.value.push(regionId)
          await nextTick()
          
          try {
            const response = await queryOperators(region.slug)
            if (response.success && response.data && response.data.length > 0) {
              regionIdData.value[regionId] = [...response.data]
            } else {
              regionIdData.value[regionId] = []
            }
          } catch (error) {
            regionIdData.value[regionId] = []
          }
        }
      }
    }
  },
  // 根据slug查找并展开区域
  expandRegionBySlug: async (slug) => {
    // 如果正在加载数据，等待加载完成
    if (loading.value) {
      while (loading.value) {
        await new Promise(resolve => setTimeout(resolve, 50))
      }
    }
    
    // 首先在当前列表中查找
    let region = regions.value.find(r => r.slug === slug)
    
    // 如果当前列表中没有找到，再等待一段时间
    if (!region) {
      await new Promise(resolve => setTimeout(resolve, 200))
      region = regions.value.find(r => r.slug === slug)
    }
    
    if (region && !expandedRegions.value.includes(region.id)) {
      // 将选中的区域移动到列表第一个位置
      moveRegionToFirst(region)
      await toggleDetails(region.id)
    } else {
      console.warn(`未找到slug为 ${slug} 的区域，当前区域列表:`, regions.value.map(r => r.slug))
    }
  }
})
</script>

<style lang="scss" scoped>
.regional-esim {
  width: 100%;
  margin-bottom: 0.7rem;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 60rpx) max(4vw, 24rpx);
  gap: max(2vh, 16rpx);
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

.details-container {
  width: 100%;
}

.details-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(4vh, 40rpx) max(4vw, 24rpx);
  gap: max(1.5vh, 12rpx);
}

.details-loading .loading-spinner {
  width: max(2.5vw, 20rpx);
  height: max(2.5vw, 20rpx);
  border: 2rpx solid #f3f3f3;
  border-top: 2rpx solid #007aff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.details-loading .loading-text {
  font-size: max(0.75rem, 20rpx);
  color: #666;
  font-weight: 500;
}

.section-title {
  padding: max(1vh, 8rpx) max(4vw, 24rpx) max(1vh, 8rpx);
  background: #f5f5f5;
  text-align: center;
}

.title-text {
  font-size: max(1.125rem, 28rpx);
  font-weight: 700;
  color: #1a1a1a;
  letter-spacing: 0.5rpx;
}

.region-list {
  padding: 0 max(4vw, 24rpx);
  display: flex;
  flex-direction: column;
  gap: max(1vh, 8rpx);
}

.region-item {
  background: white;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  overflow: hidden;
  cursor: pointer;
  
  &:hover {
    box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  }
  
  &:active {
    transform: scale(0.98);
  }
}

.region-row {
  padding: max(2vh, 16rpx) max(3vw, 24rpx);
  display: flex;
  align-items: center;
  gap: max(2vw, 16rpx);
  transition: all 0.3s ease;
  
  &:active {
    background: #f8f8f8;
  }
}

.region-flag {
  min-width: max(2rem, 48rpx);
  height: max(1.5rem, 36rpx);
  display: flex;
  align-items: center;
  justify-content: center;
}

.region-flag-image {
  width: 100%;
  height: 100%;
  border-radius: 4rpx;
  object-fit: cover;
}

.region-name {
  flex: 1;
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
  letter-spacing: 0.5rpx;
}

.arrow-container {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  padding: max(0.5vh, 4rpx);
  
  &:active {
    border-radius: 8rpx;
  }
}

.arrow-icon {
  width: max(1.2rem, 24rpx);
  height: max(1.2rem, 24rpx);
  color: #999;
  transition: all 0.3s ease;
}
</style> 