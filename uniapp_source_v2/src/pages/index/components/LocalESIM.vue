<template>
  <view class="local-esim">
    <!-- 热门国家/地区 (可滚动内容) -->
    <view class="section-title">
      <text class="title-text">{{ isShowAll ? t('home.allCountries') : t('home.hotCountries') }}</text>
    </view>
    
    <!-- 加载状态 -->
    <view v-if="loading" class="loading-container">
      <view class="loading-spinner"></view>
      <text class="loading-text">{{ t('common.loading') }}</text>
    </view>
    
    <!-- 国家列表 -->
    <view v-else class="country-list">
      <view 
        class="country-item" 
        v-for="country in countries" 
        :key="country.id"
      >
        <view class="country-row" @click="toggleDetails(country.id)">
          <view class="country-flag">
            <image 
              :src="country.image.url" 
              :alt="country.title"
              class="country-flag-image"
              mode="aspectFit"
            />
          </view>
          <text class="country-name">{{ country.title }}</text>
          <view class="arrow-container">
            <!-- <ArrowRight v-if="!expandedCountries.includes(country.id)" class="arrow-icon" />
            <ArrowDown v-else class="arrow-icon" /> -->
            <span v-if="!expandedCountries.includes(country.id)" class="iconfont icon-arrowright arrow-icon"></span>
            <span v-else class="iconfont icon-arrow-down arrow-icon"></span>
          </view>
        </view>
        <!-- 详情展开区域 -->
        <view v-if="expandedCountries.includes(country.id)" class="details-container">
          <!-- Loading状态 -->
          <view v-if="expandingCountries.has(country.id)" class="details-loading">
            <view class="loading-spinner"></view>
            <text class="loading-text">{{ t('common.loading') }}</text>
          </view>
          <!-- CardSwiper组件始终存在，但通过loading状态控制显示 -->
          <CardSwiper 
            v-show="!expandingCountries.has(country.id)"
            :ref="el => { if (el) cardSwiperRefs[country.id] = el }"
            @buy-now="handleBuyNow" 
          />
        </view>
      </view>
    </view>

  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { t } from '@/utils/i18n.js'
import {getPopularCities ,getAllCities} from '@/api/cities.js'
// import {ArrowRight,ArrowDown} from "@element-plus/icons-vue"
import "@/static/fonts/iconfont.css"
import CardSwiper from '../CardSwiper.vue'


const countries = ref([])
const loading = ref(false)
const expandedCountries = ref([])
const isShowAll = ref(false)
const cardSwiperRefs = ref({}) // 存储所有CardSwiper组件的引用
const expandingCountries = ref(new Set()) // 存储正在展开的国家ID

// 接收父组件传递的状态
const props = defineProps({
  savedState: {
    type: Object,
    default: () => ({})
  },
  dataType: {
    type: String,
    default: 'popular',
    validator: (value) => ['popular', 'all'].includes(value)
  }
})
const emit = defineEmits(['buy-now'])

const defaultCountries = ref([
  { id: 97, name: '中国香港', flag: '🇭🇰', slug: 'hong-kong' },
  { id: 44, name: '中国', flag: '🇨🇳', slug: 'china' },
  { id: 116, name: '日本', flag: '🇯🇵', slug: 'japan' },
  { id: 219, name: '泰国', flag: '🇹🇭', slug: 'thailand' },
  { id: 242, name: '越南', flag: '🇻🇳', slug: 'vietnam' },
  { id: 182, name: '韩国', flag: '🇰🇷', slug: 'south-korea' },
  { id: 103, name: '印度尼西亚', flag: '🇮🇩', slug: 'indonesia' }
])

const MAX_RETRY_COUNT = 10
const RETRY_DELAY_MS = 1000

const sleep = (duration = 0) =>
  new Promise(resolve => setTimeout(resolve, duration))

const fetchWithRetry = async (fetcher, description) => {
  let attempt = 0
  let lastError

  while (attempt < MAX_RETRY_COUNT) {
    try {
      const response = await fetcher()
      if (response?.success && Array.isArray(response.data)) {
        return response.data
      }
      throw new Error(`Invalid response for ${description}`)
    } catch (error) {
      lastError = error
      attempt += 1

      if (attempt < MAX_RETRY_COUNT) {
        console.warn(
          `${description} attempt ${attempt} failed, retrying...`,
          error
        )
        await sleep(RETRY_DELAY_MS * attempt)
      }
    }
  }

  console.error(`${description} failed after ${MAX_RETRY_COUNT} attempts`, lastError)
  throw lastError
}

// 获取热门城市数据
const fetchPopularCountries = async () => {
  loading.value = true
  try {
    countries.value = await fetchWithRetry(getPopularCities, 'fetchPopularCountries')
  } catch (error) {
    countries.value = defaultCountries.value
  } finally {
    loading.value = false
  }
}

// 获取所有国家数据
const fetchAllCountries = async () => {
  loading.value = true
  try {
    countries.value = await fetchWithRetry(getAllCities, 'fetchAllCountries')
  } catch (error) {
    countries.value = defaultCountries.value
  } finally {
    loading.value = false
  }
}



// 切换详情展开/收起
const toggleDetails = async (countryId) => {
  const index = expandedCountries.value.indexOf(countryId)
  if (index > -1) {
    expandedCountries.value.splice(index, 1)
  } else {
    // 获取该国家的slug信息
    const country = countries.value.find(c => c.id === countryId)
    expandedCountries.value.push(countryId)
    
    if (country && country.slug) {
      // 设置loading状态
      expandingCountries.value.add(countryId)
      
      try {
        // 等待下一个tick，确保CardSwiper组件已经渲染
        await nextTick()
        // 获取对应的CardSwiper组件引用
        const cardSwiperRef = cardSwiperRefs.value[countryId]
        if (cardSwiperRef && cardSwiperRef.loadPackages) {
          await cardSwiperRef.loadPackages(country.slug)
        } else {
          console.error('CardSwiper组件引用未找到或loadPackages方法不存在')
        }
      } finally {
        // 清除loading状态
        expandingCountries.value.delete(countryId)
      }
    }
  }
}

// 显示全部国家（供父组件调用）
const showAllCountries = async () => {
  if (!isShowAll.value) {
    isShowAll.value = true
    await fetchAllCountries()
    // 重新加载已展开国家的数据
    await reloadExpandedCountriesData()
  }
}

const loadData = async () => {
  if (props.dataType === 'popular') {
    await fetchPopularCountries()
    isShowAll.value = false
  } else {
    await fetchAllCountries()
    isShowAll.value = true
  }
}

// 重新加载数据
const reloadData = async () => {
  try {
    await loadData()
    await reloadExpandedCountriesData()
  } catch (error) {
    console.error('重新加载LocalESIM数据失败:', error)
  }
}

// 显示 loading 状态（用于切换 tab 时的视觉效果）
const showLoading = async () => {
  // 如果数据未加载，直接调用 reloadData（会显示 loading）
  if (!hasData()) {
    await reloadData()
    return
  }
  
  // 如果数据已加载，显示短暂的 loading 效果
  loading.value = true
  // 至少显示 200ms，让用户看到切换效果
  await new Promise(resolve => setTimeout(resolve, 200))
  loading.value = false
}

// 监听dataType变化
watch(() => props.dataType, async (newType) => {
  await loadData()
  await reloadExpandedCountriesData()
}, { immediate: false })

// 检查数据是否已加载
const hasData = () => {
  return countries.value && countries.value.length > 0
}

// 暴露方法给父组件
defineExpose({
  showAllCountries,
  toggleDetails,
  reloadData,
  hasData,
  showLoading,
  // 获取当前状态
  getCurrentState: () => ({
    expandedCountries: expandedCountries.value,
    isShowAll: isShowAll.value
  }),
  // 设置状态
  setState: async (state) => {
    // 先清空当前展开状态
    expandedCountries.value = []
    await nextTick()
    
    // 设置显示模式
    if (state.isShowAll !== undefined) {
      isShowAll.value = state.isShowAll
    }
    
    // 等待组件重新渲染
    await nextTick()
    
    // 重新展开之前展开的国家
    if (state.expandedCountries) {
      for (const countryId of state.expandedCountries) {
        const country = countries.value.find(c => c.id === countryId)
        if (country) {
          expandedCountries.value.push(countryId)
          await nextTick()
          
          const cardSwiperRef = cardSwiperRefs.value[countryId]
          if (cardSwiperRef && cardSwiperRef.loadPackages) {
            try {
              await cardSwiperRef.loadPackages(country.slug)
            } catch (error) {
              console.error('重新加载国家数据失败:', error)
            }
          }
        }
      }
    }
  },
  // 根据slug查找并展开国家
  expandCountryBySlug: async (slug) => {
    // 首先在当前列表中查找
    let country = countries.value.find(c => c.slug === slug)
    
    // 如果当前列表中没有找到，且当前显示的是popular城市，则切换到全部城市
    if (!country && !isShowAll.value) {
      await showAllCountries()
      country = countries.value.find(c => c.slug === slug)
    }
    // 找到国家且未展开
    if (country && !expandedCountries.value.includes(country.id)) {
      // 将选中的国家移动到列表第一个位置
      moveCountryToFirst(country)
      await toggleDetails(country.id)
    }
  }
})

const handleBuyNow = (card, topups, allPackages, currentIndex, packageType) => {
  emit('buy-now', card, topups, allPackages, currentIndex, packageType)
}

// 将选中的国家移动到列表第一个位置
const moveCountryToFirst = (selectedCountry) => {
  
  // 从当前列表中移除选中的国家
  const currentIndex = countries.value.findIndex(c => c.id === selectedCountry.id)
  if (currentIndex > -1) {
    countries.value.splice(currentIndex, 1)
  }
  
  // 将选中的国家添加到列表开头
  countries.value.unshift(selectedCountry)
}

// 重新加载已展开国家的数据
const reloadExpandedCountriesData = async () => {
  await nextTick()
  
  // 等待一段时间确保所有CardSwiper组件都已渲染完成
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // 为每个已展开的国家重新加载数据
  for (const countryId of expandedCountries.value) {
    const cardSwiperRef = cardSwiperRefs.value[countryId]
    if (cardSwiperRef && cardSwiperRef.loadPackages) {
      const country = countries.value.find(c => c.id === countryId)
      if (country && country.slug) {
        try {
          await cardSwiperRef.loadPackages(country.slug)
        } catch (error) {
          console.error('重新加载国家数据失败:', error)
        }
      }
    } else {
      console.warn('CardSwiper引用未找到或loadPackages方法不存在:', countryId)
    }
  }
}

// 页面加载时获取数据
onMounted(async () => {
  // 监听语言初始化完成事件
  uni.$on('languageInitialized', async (locale) => {
    console.log('LocalESIM组件收到语言初始化完成事件:', locale)
    await loadData()
  })
  
  // 监听语言切换事件
  uni.$on('localeChanged', async (locale) => {
    console.log('LocalESIM组件收到语言切换事件:', locale)
    await reloadData()
  })
  
  // 检查是否已经有语言设置，如果有则立即加载数据
  const currentLocale = uni.getStorageSync('locale')
  if (currentLocale) {
    console.log('语言已存在，立即加载数据:', currentLocale)
    await loadData()
  } else {
    console.log('等待语言初始化完成...')
  }
})

// 组件卸载时清理事件监听器
onUnmounted(() => {
  uni.$off('localeChanged')
  uni.$off('languageInitialized')
})
</script>

<style lang="scss" scoped>
.local-esim {
  width: 100%;
  margin-bottom: 0;
}

.section-title {
  padding: max(1vh, 8rpx) max(4vw, 24rpx) max(1vh, 8rpx);
  background: #f5f5f5;
}

.title-text {
  font-size: max(1.125rem, 28rpx);
  font-weight: 700;
  color: #1a1a1a;
  letter-spacing: 0.5rpx;
}

.country-list {
  padding: 0 max(4vw, 24rpx);
  display: flex;
  flex-direction: column;
  gap: max(1vh, 8rpx);
}

.country-item {
  background: white;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  overflow: hidden;
  
  &:hover {
    box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  }
}

.country-row {
  padding: max(2vh, 16rpx) max(3vw, 24rpx);
  display: flex;
  align-items: center;
  gap: max(2vw, 16rpx);
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    background: #f8f8f8;
  }
}

.country-flag {
  min-width: max(2rem, 48rpx);
  height: max(1.5rem, 36rpx);
  display: flex;
  align-items: center;
  justify-content: center;
}

.country-flag-image {
  width: 100%;
  height: 100%;
  border-radius: 4rpx;
  object-fit: cover;
}

.country-name {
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

</style> 