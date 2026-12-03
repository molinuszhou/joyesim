<template>
  <view class="shop-container">
    <!-- 顶部区域 -->
    <TopHeader />

    <!-- 搜索栏固定在顶部 -->
    <view class="sticky-header-content">
      <view class="search-bar">
        <span class="iconfont icon-search search-icon" style="width: 1rem; height: 1rem;"></span>
        <input 
          type="text" 
          class="search-input" 
          :placeholder="t('home.searchPlaceholder')" 
          v-model="searchCountyByKey"
        />
      </view>
      <SearchPanel
        v-if="searchCountyByKey"
        :value="searchCountyByKey"
        :loading="searchLoading"
        :results="searchResults"
        @country-selected="handleCountrySelected"
        @region-selected="handleRegionSelected"
        @discover-selected="handleDiscoverSelected"
      />
    </view>

    <!-- 主要内容区域 -->
    <view class="main-content">
      <view class="scrollable-content" ref="scrollableContentRef">
        <!-- 动画区域 -->
        <view
          class="animation-section"
          @touchstart.stop="onBannerTouchStart"
          @touchmove.stop="onBannerTouchMove"
          @touchend.stop="onBannerTouchEnd"
          @touchcancel.stop="onBannerTouchCancel"
        >
          <view class="animation-container">
            <c-lottie
              v-if="currentAnimationPath && isAnimationReady"
              :width="'100%'"
              :height="'30vh'"
              :data="currentAnimationData"
              :autoPlay="true"
              :loop="false"
              :renderer="rendererType"
              @complete="onAnimationComplete"
              @dataFailed="onDataFailed"
              ref="lottieRef"
            />
            <view v-else class="animation-loading">
              <view class="loading-spinner"></view>
              <text>{{ t('common.loading') }}</text>
            </view>
          </view>
          <!-- 动画下方的文字内容 -->
          <view class="banner-content">
            <text class="banner-title">{{ currentBannerTitle }}</text>
            <!-- <text class="banner-description">{{ currentBannerDescription }}</text> -->
          </view>
          <!-- 动画下方的tab，与动画联动 -->
          <view class="animation-tabs">
            <view 
              class="animation-tab" 
              :class="{ active: currentAnimationIndex === 0 }"
              @click="switchAnimation(0)"
            >
              <view class="animation-tab-indicator" :class="{ active: currentAnimationIndex === 0 }"></view>
            </view>
            <view 
              class="animation-tab" 
              :class="{ active: currentAnimationIndex === 1 }"
              @click="switchAnimation(1)"
            >
              <view class="animation-tab-indicator" :class="{ active: currentAnimationIndex === 1 }"></view>
            </view>
          </view>
        </view>

        <!-- eSIM类型标签 -->
        <view class="esim-tabs">
          <view 
            class="tab" 
            :class="{ active: activeTab === 'popular' }"
            @click="switchTab('popular')"
          >
            <text class="tab-text">{{ t('home.popular') }}</text>
          </view>
          <view 
            class="tab" 
            :class="{ active: activeTab === 'local' }"
            @click="switchTab('local')"
          >
            <text class="tab-text">{{ t('home.local') }}</text>
          </view>
          <view 
            class="tab" 
            :class="{ active: activeTab === 'regional' }"
            @click="switchTab('regional')"
          >
            <text class="tab-text">{{ t('home.regional') }}</text>
          </view>
          <view 
            class="tab" 
            :class="{ active: activeTab === 'global' }"
            @click="switchTab('global')"
          >
            <text class="tab-text">{{ t('home.global') }}</text>
          </view>
        </view>

        <!-- 根据当前选中的tab显示不同内容 -->
        <PackageList 
          :type="activeTab"
          ref="packageListRef"
          @buy-now="handlePackageBuyNow"
          @show-detail="handleShowPackageDetail"
        />
      </view>
    </view>

    <!-- 覆盖范围详情弹框 -->
    <view v-if="showCoverageModal" class="modal-overlay-cover">
      <view class="modal-content-cover">
        <view class="modal-header-cover">
          <text class="modal-title-cover">{{ t('home.coverageTitle') }}</text>
          <view class="modal-close-cover" @click.stop="closeCoverageModal">
            <!-- <Close style="width: 1rem; height: 1rem;" /> -->
            <span class="iconfont icon-close" style="width: 1rem; height: 1rem;"></span>
          </view>
        </view>
        <view class="modal-search-cover">
          <view class="search-input-wrapper">
            <!-- <Search style="width: 1rem; height: 1rem;" class="search-icon" /> -->
            <span class="iconfont icon-search search-icon" style="width: 1rem; height: 1rem;"></span>
            <input 
              type="text" 
              class="search-input" 
              :placeholder="t('home.countrySearchPlaceholder')" 
              v-model="searchKeyword"
              @input="handleSearchInput"
            />
            <view v-if="searchKeyword" class="clear-btn" @click.stop="clearSearch">
              <!-- <Close style="width: 0.8rem; height: 0.8rem;" /> -->
              <span class="iconfont icon-close" style="width: 0.8rem; height: 0.8rem;"></span>
            </view>
          </view>
          <view v-if="searchKeyword" class="search-result-info">
            <text class="result-text">{{ t('home.foundCountries', { count: searchResultCount }) }}</text>
          </view>
        </view>
        <view class="modal-body-cover">
          <view 
            class="country-item" 
            v-for="country in filteredCountries" 
            :key="country.id"
          >
            <view class="country-flag">
              <image 
                :src="country.image_url" 
                :alt="country.title"
                class="country-flag-image"
                mode="aspectFit"
              />
            </view>
            <text class="country-name">{{ country.title }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 浮动聊天按钮 -->
    <!-- <view class="fab">
      <text class="fab-icon">💬</text>
    </view> -->

    <!-- 公共底部导航栏 - 使用原生tabBar，注释掉自定义组件 -->
    <!-- <BottomNav 
      :current-page="'shop'" 
      @navigate="handleNavigation"
    /> -->
    <!-- 购买页面loading遮罩层 -->
    <!-- <view v-if="isBuyModalLoading" class="buy-modal-loading-overlay">
      <view class="buy-modal-loading-content">
        <view class="loading-spinner"></view>
        <text class="loading-text">{{ t('common.loading') || '加载中...' }}</text>
      </view>
    </view> -->

    <!-- <BuyNowModal
      :visible="buyModalVisible"
      :cardData="buyCardData"
      :topupList="buyTopupList"
      :allPackages="buyAllPackages"
      :currentPackageIndex="buyCurrentPackageIndex"
      :packageType="buyPackageType"
      @close="closeBuyModal"
    /> -->

    <PackageDetail
      :visible="packageDetailVisible"
      :item="packageDetailItem"
      :from-tab="activeTab"
      @close="closePackageDetail"
      @buy-now="handlePackageBuyNow"
    />
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { onPullDownRefresh, onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t } from '@/utils/i18n.js'
import BottomNav from '@/components/BottomNav.vue'
import TopHeader from '@/components/TopHeader.vue'
import PackageList from './components/PackageList.vue'
import SearchPanel from './components/SearchPanel.vue'
// import BuyNowModal from './components/BuyNowModal.vue'
import PackageDetail from './components/PackageDetail.vue'
import "@/static/fonts/iconfont.css"
import home1Animation from '@/static/home/home1.json'
import home2Animation from '@/static/home/home2.json'
import {getOperatorPackages} from "@/api/package.js"
import { searchCities } from '@/api/cities.js'
import { trackPageView, trackPageHide } from '@/utils/analytics.js'

const activeTab = ref('popular')
const lottieRef = ref(null)
const isAnimationReady = ref(false)
const currentAnimationIndex = ref(0)
const currentAnimationPath = ref('')
const currentAnimationData = computed(() => (
  currentAnimationIndex.value === 0 ? home1Animation : home2Animation
))

const animationFiles = [
  '/static/home/home1.json',
  '/static/home/home2.json'
]
let bannerStartX = 0
let bannerStartY = 0
let bannerDeltaX = 0
let bannerIsHorizontal = false
const BANNER_GESTURE_LOCK = 8
const BANNER_SWIPE_DISTANCE = 42

const currentBannerTitle = computed(() => {
  return currentAnimationIndex.value === 0 
    ? t('home.banner1.title')
    : t('home.banner2.title')
})

// const currentBannerDescription = computed(() => {
//   return currentAnimationIndex.value === 0
//     ? t('home.banner1.description')
//     : t('home.banner2.description')
// })

const isIOS = computed(() => {
  // #ifdef H5
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
  // #endif
  
  // #ifdef APP-PLUS
  return plus.os.name === 'iOS'
  // #endif
  
  return false
})

const isSafari = computed(() => {
  // #ifdef H5
  return /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent)
  // #endif
  
  // #ifdef APP-PLUS
  return false
  // #endif
  
  return false
})

const isIOSSafari = computed(() => {
  return isIOS.value && isSafari.value
})

const rendererType = computed(() => {
  if (isIOSSafari.value) {
    return 'svg'
  }
  if (isIOS.value) {
    return 'svg'
  }
  return 'canvas'
})

const initAnimation = async () => {
  currentAnimationPath.value = animationFiles[currentAnimationIndex.value]
  isAnimationReady.value = false
  await nextTick()
  setTimeout(() => {
    isAnimationReady.value = true
  }, 100)
}

const onDataReady = () => {
  console.log('动画数据准备完成')
}

const onAnimationComplete = () => {
  handleAnimationComplete()
}

const onDataFailed = (error) => {
  console.error('动画数据加载失败:', error)
}

const handleAnimationComplete = () => {
  if (currentAnimationIndex.value < animationFiles.length - 1) {
    currentAnimationIndex.value++
    nextTick(() => {
      initAnimation()
    })
  } else {
    currentAnimationIndex.value = 0
    nextTick(() => {
      initAnimation()
    })
  }
}

const switchAnimation = async (index) => {
  if (index !== currentAnimationIndex.value && index >= 0 && index < animationFiles.length) {
    currentAnimationIndex.value = index
    await nextTick()
    initAnimation()
  }
}

const resetBannerGesture = () => {
  bannerStartX = 0
  bannerStartY = 0
  bannerDeltaX = 0
  bannerIsHorizontal = false
}

const onBannerTouchStart = (event) => {
  if (!event.touches || !event.touches.length) return
  bannerStartX = event.touches[0].clientX
  bannerStartY = event.touches[0].clientY
  bannerDeltaX = 0
  bannerIsHorizontal = false
}

const onBannerTouchMove = (event) => {
  if (!event.touches || !event.touches.length) return
  const deltaX = event.touches[0].clientX - bannerStartX
  const deltaY = event.touches[0].clientY - bannerStartY
  if (!bannerIsHorizontal && Math.max(Math.abs(deltaX), Math.abs(deltaY)) > BANNER_GESTURE_LOCK) {
    bannerIsHorizontal = Math.abs(deltaX) > Math.abs(deltaY)
  }
  if (!bannerIsHorizontal) return
  bannerDeltaX = deltaX
  if (event.cancelable) event.preventDefault()
}

const onBannerTouchEnd = () => {
  if (bannerIsHorizontal && Math.abs(bannerDeltaX) >= BANNER_SWIPE_DISTANCE) {
    const direction = bannerDeltaX < 0 ? 1 : -1
    const nextIndex = (currentAnimationIndex.value + direction + animationFiles.length) % animationFiles.length
    switchAnimation(nextIndex)
  }
  resetBannerGesture()
}

const onBannerTouchCancel = () => {
  resetBannerGesture()
}
const searchCountyByKey = ref('')
const searchKeyword = ref('')
const showCoverageModal = ref(false)
const coverageCountries = ref([])
const searchLoading = ref(false)
const searchResults = ref([])


// 子组件引用
const packageListRef = ref(null)
const scrollableContentRef = ref(null)

// BuyNowModal 相关变量（已替换为 PackageDetail）
// const buyModalVisible = ref(false)
// const buyCardData = ref({})
// const buyTopupList = ref([])
// const buyAllPackages = ref([])
// const buyCurrentPackageIndex = ref(0)
// const buyPackageType = ref('global')
// const isBuyModalLoading = ref(false)

const packageDetailVisible = ref(false)
const packageDetailItem = ref({})

const handlePackageBuyNow = async (item) => {
  const { checkLoginStatus } = await import('@/api/auth.js')
  if (!checkLoginStatus()) {
    uni.showToast({
      title: t('common.userNotLogin') || '请先登录',
      icon: 'none',
      duration: 2000
    })
    uni.navigateTo({
      url: '/pages/login/login'
    })
    return
  }

  // 使用 PackageDetail 替代 BuyNowModal
  packageDetailItem.value = item
  packageDetailVisible.value = true
}

async function handleBuyNow(card, topups, allPackages, currentIndex, packageType) {
  const { checkLoginStatus } = await import('@/api/auth.js')
  if (!checkLoginStatus()) {
    uni.showToast({
      title: t('common.userNotLogin') || '请先登录',
      icon: 'none',
      duration: 2000
    })
    uni.navigateTo({
      url: '/pages/login/login'
    })
    return
  }

  // 使用 PackageDetail 替代 BuyNowModal
  packageDetailItem.value = card
  packageDetailVisible.value = true
}

// function closeBuyModal() {
//   buyModalVisible.value = false
//   
//   // 清理数据，防止缓存问题
//   setTimeout(() => {
//     buyCardData.value = {}
//     buyTopupList.value = []
//     buyAllPackages.value = []
//     buyCurrentPackageIndex.value = 0
//     buyPackageType.value = 'global'
//     isBuyModalLoading.value = false
//   }, 300) // 延迟清理，确保modal关闭动画完成
// }

const handleShowPackageDetail = (item) => {
  packageDetailItem.value = item
  packageDetailVisible.value = true
}

function closePackageDetail() {
  packageDetailVisible.value = false
  setTimeout(() => {
    packageDetailItem.value = {}
  }, 300)
}

const switchTab = async (tab) => {
  if (activeTab.value === tab) {
    return
  }
  activeTab.value = tab
}

const destroyAnimation = () => {
  try {
    if (lottieRef.value) {
      if (lottieRef.value.call) {
        lottieRef.value.call('stop')
      }
      lottieRef.value = null
    }
    isAnimationReady.value = false
  } catch (error) {
    console.error('销毁动画失败:', error)
  }
}

// 防抖定时器
let searchTimeout = null

// 处理搜索
const handleSearch = async () => {
  const keyword = searchCountyByKey.value.trim()
  
  // 清空之前的定时器
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
  
  // 如果关键字为空，清空搜索结果
  if (!keyword) {
    searchResults.value = []
    searchLoading.value = false
    return
  }
  
  // 设置加载状态
  searchLoading.value = true
  
  // 防抖处理，500ms后执行搜索
  searchTimeout = setTimeout(async () => {
    try {
      const results = await searchCities(keyword)
      searchResults.value = results.data || []
    } catch (error) {
      console.error('搜索城市失败:', error)
      searchResults.value = []
      // 可以在这里添加错误提示
      uni.showToast({
        title: t('common.searchError') || '搜索失败，请重试',
        icon: 'none',
        duration: 2000
      })
    } finally {
      searchLoading.value = false
    }
  }, 500)
}

// 处理显示覆盖范围弹框
const handleShowCoverage = (countries) => {
  coverageCountries.value = countries
  showCoverageModal.value = true
  searchKeyword.value = ''
}

// 关闭弹框
const closeCoverageModal = () => {
  showCoverageModal.value = false
  searchKeyword.value = ''
}

// 实时搜索
const handleSearchInput = () => {
  // 当开始输入时，确保搜索结果信息可见
  // 使用uni-app的API替代直接DOM操作
  uni.createSelectorQuery().select('.search-result-info').fields({
    style: ['opacity', 'transform']
  }).exec((res) => {
    if (res[0] && searchKeyword.value.trim()) {
      // 通过CSS类来控制显示状态，而不是直接操作DOM
      const searchResultInfo = document.querySelector('.search-result-info')
      if (searchResultInfo) {
        searchResultInfo.style.opacity = '1'
        searchResultInfo.style.transform = 'translateY(0)'
      }
    }
  })
}

// 清空搜索
const clearSearch = () => {
  // 添加淡出动画
  const searchResultInfo = document.querySelector('.search-result-info')
  if (searchResultInfo) {
    searchResultInfo.style.opacity = '0'
    searchResultInfo.style.transform = 'translateY(-5px)'
    
    // 等待动画完成后清空搜索
    setTimeout(() => {
      searchKeyword.value = ''
    }, 150)
  } else {
    searchKeyword.value = ''
  }
}

// 过滤后的国家列表
const filteredCountries = computed(() => {
  if (!coverageCountries.value.length) return []
  
  if (!searchKeyword.value.trim()) {
    return coverageCountries.value
  }
  
  const keyword = searchKeyword.value.toLowerCase().trim()
  
  return coverageCountries.value.filter(country => {
    const title = country.title.toLowerCase()
    const city_name = country.city_name.toLowerCase()
    
    // 支持中文和英文搜索
    return title.includes(keyword) || city_name.includes(keyword)
  })
})

// 搜索结果统计
const searchResultCount = computed(() => {
  return filteredCountries.value.length
})

const handleNavigation = (page) => {
  switch (page) {
    case 'myesim':
      uni.switchTab({ url: '/pages/myesim/myesim' })
      break
    case 'profile':
      uni.switchTab({ url: '/pages/profile/profile' })
      break
  }
}

const handleCountrySelected = async (event) => {
  try {
    const { data: country } = event
    searchCountyByKey.value = ''
    
    if (country && country.slug) {
      const item = {
        slug: country.slug,
        title: country.languageName || country.title,
        image_url: country.image_url,
        image: country.image_url ? { url: country.image_url } : null
      }
      handleShowPackageDetail(item)
    } else {
    if (activeTab.value !== 'local' && activeTab.value !== 'popular') {
      activeTab.value = 'local'
      }
    }
  } catch (error) {
    console.error('处理国家选择失败:', error)
  }
}

const handleRegionSelected = async (event) => {
  try {
    const { data: region } = event
    searchCountyByKey.value = ''
    
    if (region && region.slug) {
      const item = {
        slug: region.slug,
        title: region.languageName || region.title,
        image_url: region.image_url,
        image: region.image_url ? { url: region.image_url } : null
      }
      handleShowPackageDetail(item)
    } else {
    if (activeTab.value !== 'regional') {
      activeTab.value = 'regional'
      }
    }
  } catch (error) {
    console.error('处理区域选择失败:', error)
  }
}

const handleDiscoverSelected = (event) => {
  try {
    const { data: global } = event
    searchCountyByKey.value = ''
    
    if (global && global.slug) {
      const item = {
        slug: global.slug,
        title: global.languageName || global.title,
        image_url: global.image_url || '/static/img/world.png',
        image: global.image_url ? { url: global.image_url } : { url: '/static/img/world.png' }
      }
      handleShowPackageDetail(item)
    } else {
    activeTab.value = 'global'
    }
  } catch (error) {
    console.error('处理Discover选择失败:', error)
  }
}







// 监听搜索关键字变化
watch(searchCountyByKey, () => {
  handleSearch()
})

onMounted(async () => {
  await nextTick()
  initAnimation()
  
  uni.$on('localeChanged', (locale) => {
    console.log('index页面收到语言切换事件:', locale)
    setTimeout(() => {
      reloadPageData()
    }, 300)
  })
  
  uni.$on('loginStatusChanged', () => {
    handleLoginStatusChanged()
  })
})

onUnmounted(() => {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
  destroyAnimation()
  uni.$off('localeChanged')
  uni.$off('loginStatusChanged')
})

const handleLoginStatusChanged = async () => {
  const pendingPurchase = uni.getStorageSync('pending_purchase')
  if (pendingPurchase && pendingPurchase.source === 'packageDetail') {
    uni.removeStorageSync('pending_purchase')
    
    setTimeout(() => {
      if (pendingPurchase.packageData) {
        handlePackageBuyNow(pendingPurchase.packageData)
      }
    }, 500)
  }
}

const reloadPageData = async () => {
  try {
    if (packageListRef.value && packageListRef.value.reloadData) {
      await packageListRef.value.reloadData()
    }
  } catch (error) {
    console.error('重新加载页面数据失败:', error)
  }
}

// 下拉刷新处理
onPullDownRefresh(async () => {
  console.log('index页面用户触发了下拉刷新')
  
  try {
    // 刷新当前tab的数据
    await reloadPageData()
    
    // 显示刷新成功提示
    uni.showToast({
      title: t('common.refreshSuccess'),
      icon: 'success',
      duration: 1500
    })
    setTimeout(() => {
      uni.stopPullDownRefresh()
    }, 100)
  } catch (error) {
    console.error('index页面刷新失败:', error)
    // 显示刷新失败提示
    uni.showToast({
      title: t('common.refreshFailed'),
      icon: 'none',
      duration: 1500
    })
    setTimeout(() => {
      uni.stopPullDownRefresh()
    }, 100)
  }
})

// 页面显示时追踪
onPageShow(() => {
  trackPageView()
})

// 页面隐藏时追踪
onPageHide(() => {
  trackPageHide()
})
</script>

<style lang="scss" scoped>
.shop-container {
  height: 100vh;
  height: 100dvh; /* 动态视口高度，适配移动设备 */
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  /* iOS Safari兼容性处理 */
  -webkit-overflow-scrolling: touch;
  /* 防止页面整体滚动 */
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
  /* 确保内容区域填满可用空间 */
  position: relative;
}

.sticky-header-content {
  background: #f5f5f5;
  padding: max(2vh, 16rpx) max(4vw, 24rpx);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  border-bottom: 1rpx solid #e0e0e0;
  z-index: 1000;
  position: sticky;
  top: 0;
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
}

.scrollable-content {
  flex: 1;
  overflow-y: auto;
  background: #f5f5f5;
  min-height: 0;
  padding-bottom: max(2.5vh, 20rpx);
  /* 优化滚动条样式 */
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
  
  /* Webkit浏览器滚动条样式 */
  &::-webkit-scrollbar {
    width: max(0.5vw, 4rpx);
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.2);
    border-radius: max(0.25vw, 2rpx);
    
    &:hover {
      background: rgba(0, 0, 0, 0.3);
    }
  }
  
}

.search-bar {
  background: white;
  border-radius: 24rpx;
  padding: max(1vh, 8rpx) max(1.5vw, 12rpx); // 减小间距
  display: flex;
  align-items: center;
  gap: max(1.5vw, 12rpx);
  margin-bottom: max(1vh, 12rpx);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  border: 1rpx solid #e8e8e8;
  /* iOS Safari兼容性处理 */
  -webkit-appearance: none;
  appearance: none;
  // 设置选中的样式
  &:focus-within {
    border-color: #725ab8;
    box-shadow: 0 0 0 2rpx rgba(114, 90, 184, 0.1);
  }
}

.search-icon {
  font-size: max(1rem, 24rpx);
  color: #999;
  min-width: max(1rem, 24rpx);
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  outline: none;
  font-weight: 400;
  min-height: max(2rem, 40rpx);
  /* iOS Safari兼容性处理 */
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  
  &::placeholder {
    color: #999;
    font-weight: 400;
  }
}

.animation-section {
  background: white;
  margin: max(1vh, 8rpx) max(4vw, 24rpx);
  border-radius: 16rpx;
  overflow: hidden;
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.animation-container {
  width: 100%;
  max-height: max(30vh, 200rpx);
  display: flex;
  align-items: center;
  justify-content: center;
}

.animation-loading {
  width: 100%;
  min-height: max(40vh, 300rpx);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: max(1vh, 8rpx);
  color: #999;
  font-size: max(0.875rem, 24rpx);
}

.loading-spinner {
  width: 32rpx;
  height: 32rpx;
  border: 2rpx solid #f0f0f0;
  border-top: 2rpx solid #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.banner-content {
  // padding: max(0.5vh, 4rpx) max(4vw, 32rpx);
  padding: max(1.5vh, 4rpx) max(4vw, 32rpx) 0 max(4vw, 32rpx);
  display: flex;
  flex-direction: column;
  gap: max(1.5vh, 12rpx);
}

.banner-title {
  font-size: max(1.2rem, 28rpx);
  font-weight: 700;
  color: #1a1a1a;
  line-height: 1.3;
}

.banner-description {
  font-size: max(0.875rem, 26rpx);
  color: #666;
  line-height: 1.5;
}

.animation-tabs {
  display: flex;
  gap: max(1.5vw, 12rpx);
  padding: max(2vh, 16rpx) max(4vw, 32rpx);
  justify-content: center;
  align-items: center;
}

.animation-tab {
  width: max(20vw, 100rpx);
  height: max(0.8vh, 6rpx);
  background: #e0e0e0;
  border-radius: max(0.4vh, 3rpx);
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:active {
    transform: scale(0.95);
  }
}

.animation-tab-indicator {
  width: 100%;
  height: 100%;
  background: #e0e0e0;
  border-radius: max(0.4vh, 3rpx);
  transition: all 0.3s ease;
}

.animation-tab.active .animation-tab-indicator,
.animation-tab-indicator.active {
  background: linear-gradient(135deg, #667eea8a 0%, rgb(118, 75, 162) 100%);
}

.esim-tabs {
  display: flex;
  gap: 0;
  margin: max(2vh, 16rpx) max(4vw, 24rpx) 0;
  border-bottom: 1rpx solid #e0e0e0;
  position: relative;
}

.tab {
  flex: 1;
  background: transparent;
  padding: max(1.5vh, 12rpx) max(2vw, 16rpx);
  text-align: center;
  transition: all 0.3s ease;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  border-bottom: 4rpx solid transparent;
  margin-bottom: -1rpx;
  
  &.active {
    border-bottom-color: rgb(118, 75, 162);
  }
  
  &:active {
    transform: scale(0.98);
  }
}

.tab-text {
  font-size: max(0.875rem, 24rpx);
  color: #1a1a1a;
  font-weight: 400;
  letter-spacing: 0.5rpx;
  text-align: center;
  line-height: 1.2;
  
  .tab.active & {
    color: #1a1a1a;
    font-weight: 500;
  }
}


/* 小屏幕设备适配 */
@media screen and (max-width: 375px) {
  .sticky-header-content {
    padding: max(2vh, 16rpx) max(3vw, 20rpx);
  }
  
  .search-bar {
    padding: max(2.5vh, 20rpx) max(2.5vw, 20rpx);
    margin-bottom: max(2vh, 16rpx);
  }
  
  .search-input {
    font-size: max(0.875rem, 22rpx);
    min-height: max(1.8rem, 36rpx);
  }
  
  .animation-section {
    margin: max(1.5vh, 12rpx) max(3vw, 20rpx);
  }
  
  .animation-container {
    min-height: max(35vh, 250rpx);
  }
  
  .banner-content {
    padding: max(2.5vh, 20rpx) max(3vw, 24rpx);
  }
  
  .banner-title {
    font-size: max(1.25rem, 32rpx);
  }
  
  .banner-description {
    font-size: max(0.8125rem, 24rpx);
  }
  
  .esim-tabs {
    gap: max(0.8vw, 6rpx);
    margin: max(1.5vh, 12rpx) max(3vw, 20rpx);
  }
  
  .tab {
    padding: max(2vh, 16rpx) max(1.5vw, 12rpx);
  }
  
  .tab-text {
    font-size: max(0.8125rem, 22rpx);
  }
  
  .scrollable-content {
    padding-bottom: max(4vh, 32rpx);
  }
}

/* 超小屏幕设备适配 */
@media screen and (max-width: 320px) {
  .sticky-header-content {
    padding: max(1.5vh, 12rpx) max(2.5vw, 16rpx);
  }
  
  .search-bar {
    padding: max(2vh, 16rpx) max(2vw, 16rpx);
    margin-bottom: max(1.5vh, 12rpx);
  }
  
  .search-input {
    font-size: max(0.8125rem, 20rpx);
    min-height: max(1.6rem, 32rpx);
  }
  
  .animation-section {
    margin: max(1vh, 8rpx) max(2.5vw, 16rpx);
  }
  
  .animation-container {
    min-height: max(30vh, 200rpx);
  }
  
  .banner-content {
    padding: max(2vh, 16rpx) max(2.5vw, 20rpx);
  }
  
  .banner-title {
    font-size: max(1.125rem, 28rpx);
  }
  
  .banner-description {
    font-size: max(0.75rem, 22rpx);
  }
  
  .esim-tabs {
    gap: max(0.6vw, 4rpx);
    margin: max(1vh, 8rpx) max(2.5vw, 16rpx);
  }
  
  .tab {
    padding: max(1.8vh, 14rpx) max(1.2vw, 10rpx);
  }
  
  .tab-text {
    font-size: max(0.75rem, 20rpx);
  }
  
  .scrollable-content {
    padding-bottom: max(3vh, 24rpx);
  }
}

/* 大屏幕设备优化 */
@media screen and (min-width: 768px) {
  .sticky-header-content {
    padding: max(3vh, 24rpx) max(5vw, 32rpx);
  }
  
  .search-bar {
    padding: max(3.5vh, 28rpx) max(4vw, 28rpx);
    margin-bottom: max(3vh, 24rpx);
  }
  
  .search-input {
    font-size: max(1.125rem, 28rpx);
    min-height: max(2.5rem, 50rpx);
  }
  
  .esim-tabs {
    gap: max(1.5vw, 12rpx);
    margin-top: max(1.5vh, 12rpx);
  }
  
  .tab {
    padding: max(3vh, 24rpx) max(3vw, 24rpx);
  }
  
  .tab-text {
    font-size: max(1rem, 28rpx);
  }
  
  .scrollable-content {
    padding-bottom: max(6vh, 48rpx);
  }
}

/* iOS和Android滚动优化 */
@media screen and (-webkit-min-device-pixel-ratio: 2) {
  .scrollable-content {
    -webkit-overflow-scrolling: touch;
    /* 防止iOS Safari的弹性滚动 */
    overscroll-behavior: contain;
  }
}

@media screen and (-webkit-min-device-pixel-ratio: 1.5) {
  .scrollable-content {
    /* Android设备滚动优化 */
    -webkit-transform: translateZ(0);
    transform: translateZ(0);
  }
}

/* 弹框样式 */
.modal-overlay-cover {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  /* iOS Safari兼容性处理 */
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-content-cover {
  width: 85vw;
  height: 75vh;
  background: white;
  border-radius: 0.5rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: modalSlideIn 0.3s ease-out;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-header-cover {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #e8e8e8;
  background: white;
  position: relative;
  z-index: 1001;
}

.modal-title-cover {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.modal-close-cover {
  width: 1.5rem;
  height: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: all 0.2s ease;
  background: #f5f5f5;
  z-index: 10002;
  
  &:hover {
    background: #e8e8e8;
  }
  
  &:active {
    background: #d0d0d0;
    transform: scale(0.95);
  }
}

.modal-search-cover {
  padding: 0.7rem;
  border-bottom: 1px solid #f0f0f0;
  background: white;
  position: relative;
  z-index: 10001;
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  background: #f8f9fa;
  border-radius: 0.5rem;
  padding: 0.5rem;
  position: relative;
  z-index: 10002;
  border: 1px solid #e8e8e8;
  transition: all 0.2s ease;
  
  &:focus-within {
    border-color: #725ab8;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
  }
}

.search-icon {
  margin-right: 0.5rem;
  color: #999;
  z-index: 10003;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: max(0.8rem, 20rpx);
  outline: none;
  z-index: 10003;
  color: #333;
  transition: all 0.2s ease;
  
  &::placeholder {
    color: #999;
  }
}

.clear-btn {
  margin-left: 0.5rem;
  color: #999;
  cursor: pointer;
  // padding: 0.2rem;
  border-radius: 50%;
  transition: all 0.2s ease;
  z-index: 10003;
  
  &:hover {
    background: #e8e8e8;
  }
  
  &:active {
    background: #d0d0d0;
    transform: scale(0.9);
  }
}

.search-result-info {
  padding: 0.5rem;
  text-align: center;
  font-size: 0.7rem;
  color: #666;
  background: white;
  z-index: 10001;
  transition: all 0.2s ease;
  opacity: 1;
  transform: translateY(0);
}

.result-text {
  font-weight: 400;
}

.modal-body-cover {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  background: white;
  z-index: 10001;
  max-height: 60vh;
}

.country-item {
  display: flex;
  align-items: center;
  padding: 0.8rem 0.5rem 0.8rem 1.5rem;
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.2s ease;
  z-index: 10002;
  cursor: pointer;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:hover {
    background-color: #f8f9fa;
  }
  
  &:active {
    background-color: #e8e8e8;
    transform: scale(0.98);
  }
}

.country-flag {
  width: 1.5rem;
  height: 1.5rem;
  margin-right: 0.5rem;
  border-radius: 0.2rem;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.country-flag-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.country-name {
  font-size: 0.8rem;
  color: #333;
  font-weight: 500;
  flex: 1;
}

/* 购买页面loading遮罩层样式 */
.buy-modal-loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.buy-modal-loading-content {
  background: white;
  border-radius: 0.5rem;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.2);
}

.buy-modal-loading-content .loading-spinner {
  width: 2rem;
  height: 2rem;
  border: 0.2rem solid #f3f3f3;
  border-top: 0.2rem solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 0.8rem;
}

.buy-modal-loading-content .loading-text {
  font-size: 0.9rem;
  color: #666;
  text-align: center;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}


</style>
