<template>
  <view v-if="visible" class="buy-modal-mask">
    <view class="buy-modal-full">
      <!-- 关闭按钮 -->
      <scroll-view scroll-y class="modal-scroll-content">
        <!-- <view class="info-value">
            <text class="view-all-text">></text>
          </view> -->
        <!-- </view> -->
        <!-- 套餐卡片堆叠区域（仅本地和区域套餐显示） -->
        <view v-if="packageType !== 'global'" class="package-swiper-wrapper">
          <view class="package-swiper-inner">
            <!-- 显示多个套餐卡片实现堆叠效果 -->
            <view
              v-for="(item, index) in visiblePackageCards"
              :key="item.id"
              :class="['package-card-item', { 'active': index === 0, 'stacked': index > 0 }]"
              :style="getPackageCardStyle(index)"
            >
              <view class="info-list">
                <view class="info-row package-detail-header">
                  <view class="info-label">
                    <span class="info-icon flame-icon"></span>{{ t('buyNow.packageDetails') }}
                  </view>
                  <view class="modal-close-btn" @click="$emit('close')">
                    <span class="iconfont icon-close close-icon"></span>
                  </view>
                </view>
                <view class="header-gradient-line"></view>
                <!-- 可滑动的内容区域 -->
                <view class="swipeable-content"
                  @touchstart="onPackageTouchStart"
                  @touchmove="onPackageTouchMove"
                  @touchend="onPackageTouchEnd"
                >
                  <view class="info-row">
                    <view class="info-label"><span class="info-icon iconfont icon-banbengengxin"></span>{{ t('esim.coverage') }}</view>
                    <view class="info-value coverage-clickable" @click="handleCoverageClick">{{ coverageDisplayText }}</view>
                  </view>
                  <view class="info-row">
                    <view class="info-label"><span class="info-icon iconfont icon-a-shangchuanxiazai"></span>{{ t('esim.data') }}</view>
                    <view class="info-value">{{ displayCardData.data }}</view>
                  </view>
                  <view class="info-row">
                    <view class="info-label"><span class="info-icon iconfont icon-youxiaoqi"></span>{{ t('esim.validity') }}</view>
                    <view class="info-value">{{ displayCardData.validity + ' ' + t('common.day') }}</view>
                  </view>
                  <view class="info-row">
                    <view class="info-label"><span class="info-icon iconfont icon-jiagebaohu"></span>{{ t('order.price') }}</view>
                    <view class="info-value price">{{ '$ ' + displayCardData.price }}</view>
                  </view>
                </view>
              </view>
            </view>
          </view>
          <view class="package-index">
            {{ t('regionPackage.packageCount') }} · {{ allPackages.length > 0 ? ((currentPackageIndex % allPackages.length) + 1) : 0 }}/{{ allPackages.length }}
          </view>
          
        </view>

        <!-- 主卡片内容（全球套餐或单个套餐时显示） -->
        <view v-else class="main-card-full card-item active">
          <view class="info-list">
            <view class="info-row package-detail-header">
              <view class="info-label">
                <span class="info-icon flame-icon"></span>{{ t('buyNow.packageDetails') }}
              </view>
              <view class="modal-close-btn" @click="$emit('close')">
                <span class="iconfont icon-close close-icon"></span>
              </view>
            </view>
            <view class="header-gradient-line"></view>
            <view class="info-row">
              <view class="info-label"><span class="info-icon iconfont icon-banbengengxin"></span>{{ t('esim.coverage') }}</view>
              <view class="info-value coverage-clickable" @click="handleCoverageClick">{{ coverageDisplayText }}</view>
            </view>
            <view class="info-row">
              <view class="info-label"><span class="info-icon iconfont icon-a-shangchuanxiazai"></span>{{ t('esim.data') }}</view>
              <view class="info-value">{{ displayCardData.data }}</view>
            </view>
            <view class="info-row">
              <view class="info-label"><span class="info-icon iconfont icon-youxiaoqi"></span>{{ t('esim.validity') }}</view>
              <view class="info-value">{{ displayCardData.validity + ' ' + t('common.day') }}</view>
            </view>
            <view class="info-row">
              <view class="info-label"><span class="info-icon iconfont icon-jiagebaohu"></span>{{ t('order.price') }}</view>
              <view class="info-value price">{{ '$ ' + displayCardData.price }}</view>
            </view>
          </view>
        </view>
        <!-- 充值套餐轮播 -->
        <view class="section-title">{{ t('buyNow.existingTopupPlans', { count: topupList.length }) }}</view>
        <view class="topup-swiper-wrapper" v-if="topupList.length > 0">
          <view class="topup-swiper-inner"
            :style="{'min-height': topupList.length > 1 ? '10rem' : 'auto'}"
            @touchstart="onTouchStart"
            @touchmove="onTouchMove"
            @touchend="onTouchEnd"
          >
            <!-- Loading遮罩层 -->
            <view v-if="isPackageLoading || isTopupLoading" class="topup-loading-overlay">
              <view class="topup-loading-content">
                <view class="loading-spinner"></view>
                <text class="loading-text">{{ t('common.loading') }}</text>
              </view>
            </view>
            <view
              v-if="topupList.length && topupList[currentTopupIndex]"
              :key="`topup-${currentTopupIndex}-${topupList[currentTopupIndex].id}`"
              class="topup-card-full swiper-card"
            >
              <!-- 卡片内容 -->
              <view class="topup-title-full">{{ topupList[currentTopupIndex].title || '套餐详情' }}</view>
              <view class="topup-row-full">
                <text><span class="info-icon iconfont icon-a-shangchuanxiazai"></span>{{ t('esim.data') }}</text>
                <text>{{ topupList[currentTopupIndex].data || '0 GB' }}</text>
              </view>
              <view class="topup-row-full">
                <text><span class="info-icon iconfont icon-youxiaoqi"></span>{{ t('esim.validity') }}</text>
                <text>{{ (topupList[currentTopupIndex].day || 0) + ' ' + t('common.day') }}</text>
              </view>
              <view class="topup-row-full">
                <text><span class="info-icon iconfont icon-jiagebaohu"></span>{{ t('order.price') }}</text>
                <text>{{ '$ ' + (topupList[currentTopupIndex].price || '0.00') }}</text>
              </view>
            </view>
            
            <!-- 当没有topup数据且不在加载时显示占位内容 -->
            <view v-else-if="!isTopupLoading && topupList.length === 0" class="topup-placeholder">
              <view class="placeholder-content">
                <text class="placeholder-text">{{ t('common.noData') || '暂无充值套餐' }}</text>
              </view>
            </view>
          </view>
          <view class="topup-swiper-dots" v-if="topupList.length > 1">
            <view v-for="(item, idx) in topupList" :key="`dot-${item.id}`" class="dot" :class="{active: idx === currentTopupIndex}" @click="setTopupIndex(idx)"></view>
          </view>
        </view>
        
        <!-- 支持国家/地区和更多信息（可选，按图片补充） -->
        <view class="section-title support-title">{{ t('buyNow.supportedCountries') }}</view>
        <view class="support-country" v-if="coverageCity.length == 1">
          <text class="country-name">{{ coverageCity[0].title }}</text>
          <view class="country-flag" :style="{ backgroundImage: `url(${coverageCity[0].image_url})`}">
          </view>
        </view>
        <view class="country-selector" v-if="coverageCity.length > 1">
          <view class="country-search-container">
            <view class="search-input-wrapper">
              <span class="search-icon iconfont icon-sousuo"></span>
              <input 
                class="country-search-input" 
                :placeholder="t('buyNow.countrySearchPlaceholder')"
                v-model="searchKeyword"
                @input="filterCountries"
              />
            </view>
          </view>
          <view class="country-list-container">
            <view 
              v-for="(country, index) in filteredCountries" 
              :key="index"
              class="country-list-item"
              @click="selectCountry(country)"
            >
              <text class="country-item-name">{{ country.title }}</text>
              <view class="country-item-flag" :style="{ backgroundImage: `url(${country.image_url})`}"></view>
            </view>
          </view>
        </view>
        <view class="section-title more-title">{{ t('buyNow.moreInfo') }}</view>
        <view class="more-info-card">
          <view class="info-row" v-if="coveragesInfo && coveragesInfo.length > 0" style="align-items: center;">
            <text><span class="info-icon iconfont icon-signal"></span>{{ t('moreInfo.network') }}</text>
            <view class="network-container">
              <view class="network-list" :class="{ 'network-list-expanded': isNetworkExpanded }">
              <view v-for="(coverage, coverageIndex) in coveragesInfo" :key="coverageIndex" class="coverage-networks">
                <view v-for="(network, networkIndex) in coverage.networks" :key="networkIndex" class="network-item">
                  <text class="network-name">{{ network.name }}</text>
                  <text v-for="(type, typeIndex) in network.types" :key="typeIndex" class="network-type">
                    {{ type.replace(/"/g, '') }}
                  </text>
                </view>
                </view>
              </view>
              <!-- 展开按钮 -->
              <view v-if="shouldShowExpandButton" class="network-expand-btn" @click="toggleNetworkExpand">
                <span class="iconfont" :class="isNetworkExpanded ? 'icon-arrow-up' : 'icon-arrow-down'"></span>
              </view>
            </view>
          </view>
          <view class="info-row"><text><span class="info-icon iconfont icon-taocan"></span>{{ t('moreInfo.planType') }}</text><text>{{ pacakgeType }}</text></view>
          <view class="info-row info-policy">
            <text><span class="info-icon iconfont icon-youxiaoxingshenhe"></span>{{ t('moreInfo.validityPolicy') }}</text>
            <text class="policy-desc">{{ t('moreInfo.validityPolicyDescription') }}</text>
          </view>
        </view>
      </scroll-view>
      <view class="modal-footer-fixed">
        <text class="footer-price">{{ '$ ' + displayCardData.price + ' USD'}}</text>
        <button class="footer-btn" @click="handleButtonClick" @touchstart="handleBuyButtonTouch">{{ t('buyNow.purchase') }}</button>
      </view>
    </view>
    
    <!-- 安全结账弹框 -->
    <SecureCheckoutModal
      v-if="showSecureCheckoutModal"
      :visible="showSecureCheckoutModal"
      :product-data="displayCardData"
      @close="showSecureCheckoutModal = false"
    />
    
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
import { onMounted, ref, watch, nextTick, computed } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import SecureCheckoutModal from '@/components/SecureCheckoutModal.vue'
import CoverageModal from '@/components/CoverageModal.vue'
const topupList = ref([])
const currentTopupIndex = ref(0)
const coverageCity = ref([])
const coveragesInfo = ref([])
const pacakgeType = ref('')
const searchKeyword = ref('')
const filteredCountries = ref([])
const selectedCountry = ref(null)

// 新增：套餐切换相关状态
const currentPackageIndex = ref(0)
const allPackages = ref([])
const currentCardData = ref({})
const isPackageLoading = ref(false)
const isTopupLoading = ref(false)
const isUpdatingPackageData = ref(false) // 防止重复调用 updateCurrentPackageData

// 网络信息展开相关状态
const isNetworkExpanded = ref(false)

// 触摸事件相关
let startX = 0
let deltaX = 0
const packageStartX = ref(0)
const packageDeltaX = ref(0)
const isPackageSliding = ref(false)
const props = defineProps({
  visible: Boolean,
  cardData: {
    type: Object,
    default: () => ({})
  },
  topupList: {
    type: Array,
    default: () => []
  },
  // 新增：所有套餐列表（用于本地和区域套餐的卡片切换）
  allPackages: {
    type: Array,
    default: () => []
  },
  // 新增：当前套餐索引
  currentPackageIndex: {
    type: Number,
    default: 0
  },
  // 新增：套餐类型（local/regional/global）
  packageType: {
    type: String,
    default: 'global'
  }
})
onMounted(() => {
  // 使用props传入的topupList数据
  topupList.value = props.topupList || []
  
  
  // 对于本地和区域套餐，确保初始化时加载topup数据
  if (props.packageType === 'local' || props.packageType === 'regional') {
    // 如果没有topup数据，调用updateCurrentPackageData来加载
    if (topupList.value.length === 0 && allPackages.value.length > 0 && !isUpdatingPackageData.value) {
      updateCurrentPackageData()
    } else if (topupList.value.length === 0) {
    }
  } else {
    // 全球套餐使用原有逻辑
    if (topupList.value.length === 0 && props.cardData?.operator?.id) {
      loadTopupData()
    }
  }
})

// 监听props.topupList的变化
watch(() => props.topupList, (newTopupList) => {
  topupList.value = newTopupList || []
  
  // 重置当前索引
  if (topupList.value.length > 0) {
    currentTopupIndex.value = 0
  }
}, { immediate: true })

// 监听modal显示状态，自动加载topup数据
watch(() => props.visible, (isVisible) => {
  if (isVisible && topupList.value.length === 0 && !isUpdatingPackageData.value) {
    
    // modal显示且没有topup数据时，自动加载
    if (props.packageType === 'local' || props.packageType === 'regional') {
      // 本地和区域套餐使用updateCurrentPackageData
      if (allPackages.value.length > 0) {
        updateCurrentPackageData()
      } else {
        // 延迟检查，确保数据传递完成
        setTimeout(() => {
          if (allPackages.value.length > 0 && topupList.value.length === 0 && !isUpdatingPackageData.value) {
        updateCurrentPackageData()
          }
        }, 100)
      }
    } else {
      // 全球套餐使用loadTopupData
      if (props.cardData?.operator?.id) {
        loadTopupData()
      }
    }
  }
})

// 监听props变化
watch(() => props.allPackages, (newPackages) => {
  if (newPackages && newPackages.length > 0) {
    allPackages.value = newPackages
    
    // 确保使用正确的索引，优先使用传入的 currentPackageIndex
    const targetIndex = typeof props.currentPackageIndex === 'number' ? props.currentPackageIndex : currentPackageIndex.value
    if (targetIndex >= 0 && targetIndex < newPackages.length) {
      currentPackageIndex.value = targetIndex
    } else if (currentPackageIndex.value >= newPackages.length) {
      currentPackageIndex.value = 0
    }
    
    
    // 如果当前没有topup数据且不在更新中，立即加载
    if (topupList.value.length === 0 && !isUpdatingPackageData.value && (props.packageType === 'local' || props.packageType === 'regional')) {
      updateCurrentPackageData()
    }
  } else {
    allPackages.value = []
    currentPackageIndex.value = 0
  }
}, { immediate: true })

watch(() => props.currentPackageIndex, (newIndex) => {
  if (typeof newIndex === 'number' && newIndex >= 0) {
    
    // 确保索引在有效范围内
    if (allPackages.value.length > 0 && newIndex >= allPackages.value.length) {
      currentPackageIndex.value = 0
    } else {
      currentPackageIndex.value = newIndex
    }
  }
}, { immediate: true })

// 监听 packageType 变化，清理数据
watch(() => props.packageType, (newType, oldType) => {
  if (newType !== oldType) {
    // 套餐类型变化时，重置相关数据（但不重置索引，保持传递的索引）
    isPackageLoading.value = false
    packageStartX.value = 0
    packageDeltaX.value = 0
    isPackageSliding.value = false
  }
})

// 监听当前套餐变化，更新相关数据
watch(() => currentPackageIndex.value, (newIndex) => {
  if (allPackages.value.length > 0 && newIndex >= 0 && newIndex < allPackages.value.length && !isUpdatingPackageData.value) {
    updateCurrentPackageData()
  }
}, { immediate: true })

// 监听当前套餐变化，同步更新覆盖范围信息
watch(() => [currentPackageIndex.value, allPackages.value], ([newIndex, newPackages]) => {
  if ((props.packageType === 'local' || props.packageType === 'regional') && newPackages && newPackages.length > 0) {
    const currentPackage = newPackages[newIndex]
    if (currentPackage) {
      // 更新覆盖范围信息
      if (currentPackage.operator?.countries?.length > 0) {
        coverageCity.value = currentPackage.operator.countries
        filteredCountries.value = currentPackage.operator.countries
        coveragesInfo.value = currentPackage.operator.coverages || []
        
        // 更新套餐类型
        if (currentPackage.text && currentPackage.voice) {
          pacakgeType.value = t('moreInfo.dataSmsVoice')
        } else if (currentPackage.text) {
          pacakgeType.value = t('moreInfo.smsOnly')
        } else if (currentPackage.voice) {
          pacakgeType.value = t('moreInfo.voiceOnly')
        } else if (currentPackage.data) {
          pacakgeType.value = t('moreInfo.dataOnly')
        } else {
          pacakgeType.value = t('moreInfo.unknown')
        }
      } else {
        // 如果没有运营商信息，清空覆盖范围信息
        coverageCity.value = []
        filteredCountries.value = []
        coveragesInfo.value = []
        pacakgeType.value = t('moreInfo.unknown')
      }
    }
  }
}, { immediate: true })

// 监听modal关闭，清理内部状态
watch(() => props.visible, (isVisible) => {
  if (!isVisible) {
    // modal关闭时清理内部状态
    setTimeout(() => {
      isPackageLoading.value = false
      isTopupLoading.value = false
      isUpdatingPackageData.value = false
      packageStartX.value = 0
      packageDeltaX.value = 0
      isPackageSliding.value = false
      showSecureCheckoutModal.value = false
    }, 300) // 延迟清理，确保关闭动画完成
  }
})

watch(() => props.cardData, (newCardData) => {
  if (props.packageType === 'global') {
    // 全球套餐保持原有逻辑
    if(newCardData?.operator?.countries?.length > 0){
      coverageCity.value = newCardData.operator.countries
      filteredCountries.value = newCardData.operator.countries
      coveragesInfo.value = newCardData.operator.coverages
      if(newCardData.text && newCardData.voice){
        pacakgeType.value = t('moreInfo.dataSmsVoice');
      }else if(newCardData.text){
        pacakgeType.value = t('moreInfo.smsOnly');
      }else if(newCardData.voice){
        pacakgeType.value = t('moreInfo.voiceOnly');
      }else if(newCardData.data){
        pacakgeType.value = t('moreInfo.dataOnly');
      }else{
        pacakgeType.value = t('moreInfo.unknown');
      }
    }
    currentCardData.value = newCardData
  } else {
    // 本地和区域套餐：直接使用传入的 cardData 更新 currentCardData
    if (newCardData) {
      currentCardData.value = { ...newCardData }
    }
  }
}, { immediate: true })
const emit = defineEmits(['close'])

// 计算属性：当前显示的卡片数据
const displayCardData = computed(() => {
  // 对于本地和区域套餐，根据当前索引从 allPackages 中获取数据
  if ((props.packageType === 'local' || props.packageType === 'regional') && allPackages.value.length > 0) {
    const currentPackage = allPackages.value[currentPackageIndex.value]
    if (currentPackage) {
      const displayData = {
        id: currentPackage.id,
        title: currentPackage.title,
        coverage: currentPackage.coverage || (currentPackage.operator ? t('regionPackage.countriesRegions', { count: currentPackage.operator.countries.length }) : ''),
        region: currentPackage.region || currentPackage.coverage,
        data: currentPackage.data || 'N/A',
        validity: currentPackage.validity || currentPackage.day || 'N/A',
        price: currentPackage.price || 'N/A',
        countries: currentPackage.countries || (currentPackage.operator ? currentPackage.operator.countries : []),
        operator: currentPackage.operator,
        text: currentPackage.text,
        voice: currentPackage.voice
      }
      
      
      return displayData
    }
  }
  
  // 对于全球套餐或没有套餐数据时，使用 currentCardData
  
  return currentCardData.value
})

// 计算属性：网络总数
const totalNetworkCount = computed(() => {
  if (!coveragesInfo.value || coveragesInfo.value.length === 0) {
    return 0
  }
  
  let total = 0
  coveragesInfo.value.forEach(coverage => {
    if (coverage.networks && coverage.networks.length > 0) {
      total += coverage.networks.length
    }
  })
  
  return total
})

// 计算属性：是否需要显示展开按钮
const shouldShowExpandButton = computed(() => {
  return totalNetworkCount.value > 5
})

// 计算属性：可见的套餐卡片（用于堆叠效果）
const visiblePackageCards = computed(() => {
  if (allPackages.value.length === 0) {
    return []
  }
  
  const cards = []
  const total = allPackages.value.length
  
  // 确保当前索引在有效范围内
  const safeCurrentIndex = Math.max(0, Math.min(currentPackageIndex.value, total - 1))
  
  if (total <= 1) {
    // 当套餐数据小于等于1时，直接显示卡片
    const packageItem = allPackages.value[0]
    if (packageItem) {
      cards.push({
        id: packageItem.id,
        title: packageItem.title,
        coverage: packageItem.coverage || (packageItem.operator ? t('regionPackage.countriesRegions', { count: packageItem.operator.countries.length }) : ''),
        region: packageItem.region || packageItem.coverage,
        data: packageItem.data || 'N/A',
        validity: packageItem.validity || packageItem.day || 'N/A',
        price: packageItem.price || 'N/A',
        countries: packageItem.countries || (packageItem.operator ? packageItem.operator.countries : []),
        operator: packageItem.operator,
        text: packageItem.text,
        voice: packageItem.voice,
        originalIndex: 0
      })
    }
  } else {
    // 当套餐数据大于1时，固定设置4个重叠卡片
    for (let i = 0; i < 4; i++) {
      const index = (safeCurrentIndex + i) % total
      const packageItem = allPackages.value[index]
      if (packageItem) {
        cards.push({
          id: packageItem.id,
          title: packageItem.title,
          coverage: packageItem.coverage || (packageItem.operator ? t('regionPackage.countriesRegions', { count: packageItem.operator.countries.length }) : ''),
          region: packageItem.region || packageItem.coverage,
          data: packageItem.data || 'N/A',
          validity: packageItem.validity || packageItem.day || 'N/A',
          price: packageItem.price || 'N/A',
          countries: packageItem.countries || (packageItem.operator ? packageItem.operator.countries : []),
          operator: packageItem.operator,
          text: packageItem.text,
          voice: packageItem.voice,
          originalIndex: index
        })
      }
    }
  }
  
  
  return cards
})

// 更新当前套餐数据
const updateCurrentPackageData = async () => {
  if (isUpdatingPackageData.value) {
    return // 防止重复调用
  }
  
  if (allPackages.value.length === 0) {
    return
  }
  
  // 确保索引在有效范围内
  if (currentPackageIndex.value < 0 || currentPackageIndex.value >= allPackages.value.length) {
    currentPackageIndex.value = 0
  }
  
  const packageItem = allPackages.value[currentPackageIndex.value]
  if (!packageItem) {
    return
  }
  
  
  isUpdatingPackageData.value = true
  
  // 开始加载
  isPackageLoading.value = true
  // 更新当前卡片数据
  currentCardData.value = {
    id: packageItem.id,
    title: packageItem.title,
    coverage: packageItem.coverage || (packageItem.operator ? t('regionPackage.countriesRegions', { count: packageItem.operator.countries.length }) : ''),
    region: packageItem.region || packageItem.coverage,
    data: packageItem.data || 'N/A',
    validity: packageItem.validity || packageItem.day || 'N/A',
    price: packageItem.price || 'N/A',
    countries: packageItem.countries || (packageItem.operator ? packageItem.operator.countries : []),
    operator: packageItem.operator,
    text: packageItem.text,
    voice: packageItem.voice
  }
  
  // 确保 validity 字段有正确的值
  if (!currentCardData.value.validity || currentCardData.value.validity === 'N/A' || currentCardData.value.validity === 'undefined') {
    currentCardData.value.validity = packageItem.day || packageItem.validity || 'N/A'
  }
  
  // 更新覆盖范围信息
  if (packageItem.operator?.countries?.length > 0) {
    coverageCity.value = packageItem.operator.countries
    filteredCountries.value = packageItem.operator.countries
    coveragesInfo.value = packageItem.operator.coverages || []
    
    // 更新套餐类型
    if (packageItem.text && packageItem.voice) {
      pacakgeType.value = t('moreInfo.dataSmsVoice')
    } else if (packageItem.text) {
      pacakgeType.value = t('moreInfo.smsOnly')
    } else if (packageItem.voice) {
      pacakgeType.value = t('moreInfo.voiceOnly')
    } else if (packageItem.data) {
      pacakgeType.value = t('moreInfo.dataOnly')
    } else {
      pacakgeType.value = t('moreInfo.unknown')
    }
  } else {
    // 如果没有运营商信息，清空覆盖范围信息
    coverageCity.value = []
    filteredCountries.value = []
    coveragesInfo.value = []
    pacakgeType.value = t('moreInfo.unknown')
  }
  
  // 重新获取topup数据
  await updateTopupData(packageItem)
  
  // 数据加载完成，关闭loading状态
  isPackageLoading.value = false
  isUpdatingPackageData.value = false
}

// 加载topup数据
const loadTopupData = async () => {
  if (isTopupLoading.value) return // 防止重复请求
  
  try {
    isTopupLoading.value = true
    const operatorId = props.cardData?.operator?.id || props.cardData?.operator_id
    if (operatorId) {
      const { getOperatorPackages } = await import('@/api/package.js')
      const response = await getOperatorPackages(operatorId, 'topup')
      if (response.success && response.data) {
        topupList.value = response.data
        currentTopupIndex.value = 0
      } else {
        console.error('获取topup数据失败:', response.message)
        topupList.value = []
      }
    } else {
      console.warn('未找到运营商ID，无法获取topup数据')
      topupList.value = []
    }
  } catch (error) {
    console.error('获取topup数据异常:', error)
    topupList.value = []
  } finally {
    isTopupLoading.value = false
  }
}

// 更新topup数据
const updateTopupData = async (packageItem) => {
  if (isTopupLoading.value) {
    return // 防止重复请求
  }
  
  try {
    isTopupLoading.value = true
    
    // 优先使用传入的packageItem，如果没有则使用displayCardData
    let targetOperatorId = packageItem?.operator?.id
    let targetPackageId = packageItem?.id
    
    if (!targetOperatorId) {
      // 如果传入的packageItem没有运营商ID，尝试从displayCardData获取
      const displayData = displayCardData.value
      targetOperatorId = displayData?.operator?.id
      targetPackageId = displayData?.id
    }
    
    
    if (targetOperatorId) {
      const { getOperatorPackages } = await import('@/api/package.js')
      const response = await getOperatorPackages(targetOperatorId, 'topup')
      
      if (response.success && response.data) {
        topupList.value = response.data
        currentTopupIndex.value = 0
      } else {
        topupList.value = []
      }
    } else {
      topupList.value = []
    }
  } catch (error) {
    console.error('BuyNowModal: updateTopupData - 获取topup数据异常:', error)
    topupList.value = []
  } finally {
    isTopupLoading.value = false
  }
}

// 安全结账相关
const showSecureCheckoutModal = ref(false)
const showCoverageModal = ref(false)

const coverageDisplayText = computed(() => {
  if (displayCardData.value?.operator?.countries && displayCardData.value.operator.countries.length > 0) {
    const count = displayCardData.value.operator.countries.length
    if (count > 1) {
      return t('globalEsim.countriesRegions', { count })
    }
    return displayCardData.value.operator.countries[0]?.title || displayCardData.value?.region || displayCardData.value?.coverage || ''
  }
  return displayCardData.value?.region || displayCardData.value?.coverage || ''
})

const coverageCountries = computed(() => {
  if (displayCardData.value?.operator?.countries) {
    return displayCardData.value.operator.countries
  }
  return []
})

const handleCoverageClick = () => {
  if (coverageCountries.value.length > 0) {
    showCoverageModal.value = true
  }
}

function showSecureCheckout() {
  showSecureCheckoutModal.value = true
}

// 统一的按钮点击处理函数
function handleButtonClick(e) {
  e.preventDefault()
  e.stopPropagation()
  
  // 防止重复点击
  if (showSecureCheckoutModal.value) {
    return
  }
  
  // 使用 nextTick 确保DOM更新完成
  nextTick(() => {
    showSecureCheckout()
  })
}

// H5环境下的购买按钮触摸事件处理
function handleBuyButtonTouch(e) {
  // 防止事件冒泡
  e.preventDefault()
  e.stopPropagation()
  
  // 防止重复点击
  if (showSecureCheckoutModal.value) {
    return
  }
  
  // 在H5环境下，touchstart事件可能比click事件更可靠
  // #ifdef H5
  nextTick(() => {
  showSecureCheckout()
  })
  // #endif
}

// 套餐切换相关函数
const setPackageIndex = (idx) => {
  if (allPackages.value.length === 0) {
    return
  }
  
  if (typeof idx !== 'number' || idx < 0 || idx >= allPackages.value.length) {
    return
  }
  
  
  currentPackageIndex.value = idx
  
  // 强制立即更新当前卡片数据
  nextTick(() => {
    updateCurrentPackageData()
  })
}

// 获取套餐卡片样式
const getPackageCardStyle = (index) => {
  if (index === 0) {
    // 当前卡片 - 按照图片效果设置滑动
    const slideOffset = packageDeltaX.value * 0.8 // 增加滑动幅度，更明显跟随手指
    const rotation = packageDeltaX.value * 0.3 // 增加旋转效果，更明显的翻滚
    return {
      zIndex: 10,
      opacity: 1,
      transform: `translateX(calc(-50% + ${slideOffset}rem)) translateY(0) scale(1) rotate(${rotation}deg)`
    }
  } else {
    // 堆叠的卡片 - 左右居中，增加上下偏移
    const offsetY = index * 1.2 // 向下偏移
    const scale = 1 - (index * 0.1) // 保持缩放差异
    const opacity = 1 // 保持透明度差异
    
    return {
      zIndex: 10 - index,
      opacity: Math.max(0.2, opacity), // 确保最小透明度
      transform: `translateX(-50%) translateY(${offsetY}rem) scale(${scale})`
    }
  }
}

// 套餐卡片触摸事件
function onPackageTouchStart(e) {
  if (isPackageSliding.value || allPackages.value.length <= 1) {
    return
  }
  
  packageStartX.value = e.touches[0].clientX
  packageDeltaX.value = 0
  e.stopPropagation()
}

function onPackageTouchMove(e) {
  if (isPackageSliding.value || allPackages.value.length <= 1) return
  e.preventDefault()
  packageDeltaX.value = e.touches[0].clientX - packageStartX.value
}

function onPackageTouchEnd(e) {
  
  if (isPackageSliding.value || allPackages.value.length <= 1) {
    packageStartX.value = 0
    packageDeltaX.value = 0
    return
  }
  
  if (Math.abs(packageDeltaX.value) > 50) {
    isPackageSliding.value = true
    if (packageDeltaX.value < 0) {
      // 向左滑动，显示下一个套餐
      const nextIndex = (currentPackageIndex.value + 1) % allPackages.value.length
      setPackageIndex(nextIndex)
    } else {
      // 向右滑动，显示上一个套餐
      const prevIndex = (currentPackageIndex.value - 1 + allPackages.value.length) % allPackages.value.length
      setPackageIndex(prevIndex)
    }
    
    // 立即重置滑动状态，让卡片滑动完成
    packageStartX.value = 0
    packageDeltaX.value = 0
    isPackageSliding.value = false
  } else {
    packageStartX.value = 0
    packageDeltaX.value = 0
  }
  
  e.stopPropagation()
}

function setTopupIndex(idx) {
  if (!topupList.value || topupList.value.length === 0) {
    return
  }
  
  if (idx >= 0 && idx < topupList.value.length) {
    const oldIndex = currentTopupIndex.value
    currentTopupIndex.value = idx
    
    // 添加触觉反馈（如果设备支持）
    try {
      // 检查 navigator 对象是否存在且支持 vibrate
      if (typeof navigator !== 'undefined' && navigator && navigator.vibrate) {
        navigator.vibrate(50)
      }
    } catch (error) {
    }
    
    // 强制更新视图
    nextTick(() => {
      // 确保视图更新
    })
  } else {
  }
}
function onTouchStart(e) {
  if (!topupList.value || topupList.value.length <= 1) return
  
  // 记录触摸开始位置
  startX = e.touches[0].clientX
  deltaX = 0
  
  // 防止触摸事件冒泡
  e.stopPropagation()
}

function onTouchMove(e) {
  if (!topupList.value || topupList.value.length <= 1) return
  
  // 阻止默认行为，防止页面滚动干扰
  e.preventDefault()
  
  deltaX = e.touches[0].clientX - startX
}

function onTouchEnd(e) {
  if (!topupList.value || topupList.value.length <= 1) {
    startX = 0
    deltaX = 0
    return
  }
  
  // 降低触摸阈值，提高在iPhone上的响应性
  if (Math.abs(deltaX) > 30) { // 触摸阈值从50降低到30
    if (deltaX < 0) {
      // 向左滑动，显示下一个套餐
      const nextIndex = (currentTopupIndex.value + 1) % topupList.value.length
      setTopupIndex(nextIndex)
    } else {
      // 向右滑动，显示上一个套餐
      const prevIndex = (currentTopupIndex.value - 1 + topupList.value.length) % topupList.value.length
      setTopupIndex(prevIndex)
    }
  } else {
  }
  
  // 防止触摸事件冒泡
  e.stopPropagation()
  
  startX = 0
  deltaX = 0
}

function filterCountries() {
  if (!searchKeyword.value.trim()) {
    filteredCountries.value = coverageCity.value
  } else {
    filteredCountries.value = coverageCity.value.filter(country => {
      let cTitle = country.title ? country.title.toLowerCase() : country.city_name.toLowerCase()
      return cTitle.includes(searchKeyword.value.toLowerCase())
    })
  }
}

function selectCountry(country) {
  selectedCountry.value = country
  searchKeyword.value = ''
  filterCountries()
}

// 切换网络信息展开状态
function toggleNetworkExpand() {
  isNetworkExpanded.value = !isNetworkExpanded.value
}
</script>

<style scoped lang="scss">
.buy-modal-mask {
  position: fixed;
  left: 0; 
  top: max(5vh, 40rpx); // 距离顶部一定距离，防止误操作iPhone原生操作栏
  right: 0; 
  bottom: 0;
  width: 100vw;
  height: calc(100vh - max(5vh, 40rpx));
  background: rgba(0,0,0,0.35);
  z-index: 9999;
  display: flex;
  align-items: stretch;
  justify-content: center;
}
.buy-modal-full {
  width: 100vw;
  height: 100%;
  background: #fff;
  border-radius: 0;
  display: flex;
  flex-direction: column;
  position: relative;
  max-width: 600px;
  margin: 0 auto;
}
.package-detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.2rem 1.5rem 0.5rem 1.5rem;
  // background: #fffbe9;
  border-top-left-radius: 1.2rem;
  border-top-right-radius: 1.2rem;
  position: relative;
  z-index: 10;
}

.package-detail-header .info-label {
  display: flex;
  align-items: center;
  font-size: 1.15rem;
  font-weight: 700;
  // color: #ff7e3f;
}

.package-detail-header .flame-icon {
  margin-right: 0.4rem;
  font-size: 1.2rem;
}

.package-detail-header .modal-close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  width: 2rem;
  height: 2rem;
  cursor: pointer;
  margin-left: 1rem;
}

.package-detail-header .close-icon {
  font-size: 1.3rem;
  // color: #ff7
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.2rem 1.5rem 0.5rem 1.5rem;
  background: #fffbe9;
  border-top-left-radius: 1.2rem;
  border-top-right-radius: 1.2rem;
  position: relative;
  z-index: 10;
}
.modal-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: #ff7e3f;
  display: flex;
  align-items: center;
}
.modal-close-btn {
  position: static; // 取消绝对定位
  background: transparent;
  width: auto;
  height: auto;
  margin-left: 1rem;
  z-index: 20;
  cursor: pointer;
  transition: background 0.2s;
}
.close-icon {
  width: 1.6rem;
  height: 1.6rem;
}
.modal-close-btn:hover {
  background: rgba(0,0,0,0.32);
}
.modal-scroll-content {
  flex: 1 1 auto;
  overflow-y: auto;
  // 高度 = buy-modal-full高度 - modal-footer-fixed高度
  // height: calc(100% - 3.5rem); // 4.5rem为footer高度
  padding-bottom: max(10vh, 80rpx); // 进一步增加底部间距，确保内容完全不被购买栏遮挡
  padding-top: max(2vh, 16rpx); // 减少顶部间距
  
  /* 滚动性能优化 */
  -webkit-overflow-scrolling: touch;
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  
  /* 减少重绘和重排 */
  contain: layout style paint;
}
.main-card-full {
  margin: 0 4vw 4vw 4vw;
  border-radius: 0.5rem;
  box-shadow: 0 0.2rem 1.2rem rgba(0,0,0,0.10);
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  background: transparent;
}
.footer-btn {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: max(0.5rem, 10rpx); 
  font-size: max(1rem, 20rpx);
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s; 
  display: flex;
  align-items: center;
  gap: max(0.5rem, 10rpx);
  min-width: max(6rem, 120rpx);
  justify-content: center;
  /* 确保按钮靠右显示 */
  flex-shrink: 0;
  margin-right: 0;
  /* 优化触摸体验 */
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  /* H5环境优化 */
  position: relative;
  z-index: 10;
  user-select: none;
  -webkit-user-select: none;
  /* 确保按钮可点击 */
  pointer-events: auto;
  /* 浏览器兼容性优化 */
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  /* 确保按钮有足够的点击区域 */
  min-height: 44px;
  padding: 0rem 1rem;
  /* 防止双击缩放 */
  touch-action: manipulation;
  -ms-touch-action: manipulation;
}

.footer-btn:hover {
  background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
}

.footer-btn:active {
  background: linear-gradient(135deg, #4e5bc6 0%, #5e377e 100%);
  transform: scale(0.98);
}
.card-item {
  position: relative;
  background: linear-gradient(135deg, #f8f9ff 60%, #e3e7fa 100%);
  border-top-left-radius: 0;
  border-top-right-radius: 0;
  border-bottom-right-radius: 0.5rem;
  border-bottom-left-radius: 0.5rem;
  box-shadow: 0 0.3rem 1.2rem rgba(102, 126, 234, 0.13);
  padding: 0;
  box-sizing: border-box;
  cursor: pointer;
  user-select: none;
  transition: box-shadow 0.3s, opacity 0.3s;
  z-index: 1;
}
.card-item.active {
  z-index: 2;
  opacity: 1;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0,0,0,0.10), 0.8rem 0.6rem 1.2rem -0.2rem rgba(102, 126, 234, 0.18);
}
.info-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  color: #000000;
  font-size: 1.1rem;
}
.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid rgba(255,255,255,0.18);
  padding: 0.5rem 1.2rem;
  font-size: 1.1rem;
  font-weight: 400;
}
.info-row:last-child {
  border-bottom: none;
}
.info-label {
  display: flex;
  align-items: center;
  font-weight: 400;
  font-size: 0.9rem;
  letter-spacing: 1px;
}
.info-icon {
  margin-right: 0.5rem;
  font-size: 1.0rem;
}
.info-value {
  font-weight: 500;
  font-size: 1.1rem;
  text-align: right;
}
.info-value.price {
  font-size: 1.3rem;
  font-weight: 700;
  color: #000000;
}
.coverage-clickable {
  color: #667eea;
  cursor: pointer;
}
.section-title {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 2vw 0 1vw 4vw;
  color: #222;
}
.topup-list-full {
  display: flex;
  flex-direction: column;
  gap: 2vw;
  margin: 0 4vw 2vw 4vw;
}
.topup-card-full {
  background: linear-gradient(135deg, #f8f9ff 60%, #e3e7fa 100%);
  border-radius: 0.5rem;
  color: #000000;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0,0,0,0.10), 0.8rem 0.6rem 1.2rem -0.2rem rgba(102, 126, 234, 0.18);
  padding: 2vw 3vw;
  display: flex;
  flex-direction: column;
  gap: 0.7vw;
}
.topup-title-full {
  font-size: 1.1rem;
  font-weight: 600;
  margin-bottom: 0.5vw;
  padding: 0.5rem 1.2rem;
}
.topup-row-full {
  display: flex;
  justify-content: space-between;
  font-size: 0.98rem;
}
.support-title {
  margin-top: 2vw;
}
.support-country {
  display: flex;
  align-items: center;
  margin: 0 4vw 2vw 4vw;
  justify-content: space-between;
}
.country-name {
  font-size: 1rem;
  color: #222;
  margin-right: 1vw;
}
.country-flag {
  width: 2.2rem;
  height: 1.4rem;
  border-radius: 0.3rem;
  border: 1px solid #eee;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.country-selector {
  margin: 0 4vw 2vw 4vw;
  // background: #f8f8f8;
  background: #fff;
  border-radius: 0.5rem;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0, 0, 0, 0.1), 0.8rem 0.6rem 1.2rem -0.2rem #f8f8f8;
  overflow: hidden;
}

.country-search-container {
  padding: 1rem;
  border-bottom: 1px solid #f0f0f0;
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: #f8f9fa;
  // background: #fff;
  border-radius: 0.5rem;
  padding: 0.6rem 1rem;
}

.search-icon {
  color: #999;
  font-size: 1rem;
  margin-right: 0.5rem;
}

.country-search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 0.95rem;
  color: #333;
  outline: none;
}

.country-search-input::placeholder {
  color: #999;
}

.country-list-container {
  max-height: 12rem;
  overflow-y: auto;
}

.country-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.8rem 1.5rem;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background-color 0.2s;
}

.country-list-item:last-child {
  border-bottom: none;
}

.country-list-item:hover {
  background-color: #f8f9ff;
}

.country-item-name {
  font-size: 0.95rem;
  color: #333;
  font-weight: 400;
}

.country-item-flag {
  width: 2rem;
  height: 1.3rem;
  border-radius: 0.2rem;
  border: 1px solid #eee;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
.more-title {
  margin-top: 2vw;
}
.more-info-card {
  // background: #f8f8f8;
  background: #fff;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0, 0, 0, 0.1), 0.8rem 0.6rem 1.2rem -0.2rem #f8f8f8;
  border-radius: 1vw;
  margin: 0 4vw 2vw 4vw;
  padding: 2vw 3vw;
  display: flex;
  flex-direction: column;
  gap: 1vw;
}
.info-policy {
  align-items: flex-start;
  flex-direction: column;
  gap: 0.5vw;
}
.policy-desc {
  font-size: 0.92rem;
  color: #999;
  margin-top: 0.5vw;
}
.network-container {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem; /* 增加间距 */
  flex: 1;
}

.network-list {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.3rem;
  flex: 1;
  max-height: 8rem; /* 默认最大高度，显示约5个网络项 */
  overflow: hidden;
  transition: max-height 0.3s ease;
  padding-right: 1.2rem; /* 增加滚动条预留空间 */
}

.network-list-expanded {
  max-height: 20rem; /* 展开时的最大高度 */
  overflow-y: auto; /* 启用垂直滚动 */
  -webkit-overflow-scrolling: touch; /* iOS平滑滚动 */
  /* 自定义滚动条样式 */
  scrollbar-width: thin;
  scrollbar-color: #d0d0d0 #f0f0f0;
}

/* Webkit浏览器滚动条样式 */
.network-list-expanded::-webkit-scrollbar {
  width: 6px; /* 增加滚动条宽度 */
}

.network-list-expanded::-webkit-scrollbar-track {
  background: #f0f0f0; /* 添加轨道背景 */
  border-radius: 3px;
  margin: 0.2rem 0; /* 上下留白 */
}

.network-list-expanded::-webkit-scrollbar-thumb {
  background: #d0d0d0; /* 调整滚动条颜色 */
  border-radius: 3px;
  border: 1px solid #f0f0f0; /* 添加边框增加间距感 */
}

.network-list-expanded::-webkit-scrollbar-thumb:hover {
  background: #b0b0b0; /* 悬停时颜色 */
}
.coverage-networks {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  width: 100%;
}
.network-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  justify-content: flex-end;
  flex-wrap: nowrap;
}
.network-name {
  font-size: 1rem;
  font-weight: 500;
  color: #222;
}
.network-type {
  background: linear-gradient(135deg, #f8f9ff 0%, #e3e7fa 100%);
  color: #667eea;
  font-size: 0.8rem;
  padding: 0.1rem 0.4rem;
  border-radius: 0.3rem;
  font-weight: 500;
  border: 1px solid rgba(102, 126, 234, 0.2);
}

.network-expand-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  background: #f5f5f5;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  align-self: center; /* 垂直居中 */
  margin-top: 0.2rem; /* 与网络列表顶部对齐 */
}

.network-expand-btn:hover {
  background: #e0e0e0;
  transform: scale(1.05);
}

.network-expand-btn:active {
  transform: scale(0.95);
}

.network-expand-btn .iconfont {
  font-size: 0.8rem;
  color: #666;
  transition: transform 0.2s ease;
}
.modal-footer-fixed {
  position: absolute;
  left: 0; 
  right: 0; 
  bottom: 0;
  background: #fff;
  border-top: 1px solid #ddd;
  padding: 0.5rem 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between; // 价格靠左，按钮靠右
  z-index: 100;
  box-shadow: 0 -0.1rem 0.5rem rgba(0,0,0,0.04);
}
.footer-price {
  font-size: max(1.1rem, 22rpx); // 与安全结账的amount-value保持一致
  font-weight: 600; // 与安全结账的amount-value保持一致
  color: #333; // 与安全结账的amount-value保持一致
  /* 确保价格显示完整 */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* 确保价格靠左显示 */
  flex-shrink: 0;
  margin-right: auto;
}
.topup-swiper-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 1.5rem;
  /* 确保触摸事件正常工作 */
  position: relative;
  z-index: 1;
}
.topup-swiper-inner {
  width: 100vw;
  display: flex;
  align-items: center;
  justify-content: center;
  /* min-height: 10rem; */
  position: relative;
  /* 优化触摸体验 */
  touch-action: pan-x;
  -webkit-user-select: none;
  user-select: none;
  /* 确保触摸事件正常工作 */
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  -khtml-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}
.swiper-card {
  margin: 0 auto;
  width: 100vw;
  margin: 0vw 4vw;
  transition: opacity 0.2s ease-in-out;
  /* 优化触摸切换 */
  will-change: opacity;
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  /* 确保触摸事件正常工作 */
  position: relative;
  z-index: 2;
}
.topup-swiper-dots {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 1rem 0 0 0;
  gap: 0.8rem;
}
.dot {
  width: max(0.7rem, 14rpx);
  height: max(0.7rem, 14rpx);
  border-radius: 50%;
  background: #e0e0e0;
  transition: background 0.2s;
  cursor: pointer;
  /* 确保触摸事件正常工作 */
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.dot.active {
  background: #444;
}

.header-gradient-line {
  height: 0.18rem;
  width: 100%;
  margin: 0.1rem 0 0.8rem 0;
  border: none;
  border-radius: 1rem;
  background: linear-gradient(135deg, #f8f9ff 0%, #e3e7fa 100%);
}
@media (max-width: 600px) {
  .buy-modal-full {
    max-width: 100vw;
  }
  .network-item {
    flex-direction: row;
    align-items: center;
    gap: 0.3rem;
  }
  .network-type {
    font-size: 0.75rem;
    padding: 0.05rem 0.3rem;
  }
  .network-container {
    gap: 0.5rem; /* 移动端间距稍小 */
  }
  .network-list {
    max-height: 6rem; /* 移动端默认高度稍小 */
    padding-right: 0.8rem; /* 移动端滚动条空间 */
  }
  .network-list-expanded {
    max-height: 15rem; /* 移动端展开高度 */
  }
  .network-expand-btn {
    width: 1.8rem;
    height: 1.8rem;
    margin-top: 0.1rem; /* 移动端对齐调整 */
  }
  .network-expand-btn .iconfont {
    font-size: 0.7rem;
  }
  .country-selector {
    margin: 0 3vw 1.5vw 3vw;
  }
  .country-search-container {
    padding: 0.8rem;
  }
  .search-input-wrapper {
    padding: 0.5rem 0.8rem;
  }
  .country-list-item {
    padding: 0.7rem 1.5rem;
  }
  .country-item-name {
    font-size: 0.9rem;
  }
  .country-item-flag {
    width: 1.8rem;
    height: 1.2rem;
  }
}

/* iOS设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 2) {
  .buy-modal-mask {
    top: max(6vh, 48rpx); // iOS设备增加顶部距离
    height: calc(100vh - max(6vh, 48rpx));
  }
  
  .modal-scroll-content {
    -webkit-overflow-scrolling: touch;
    padding-bottom: max(12vh, 96rpx); // iOS设备增加底部间距
  }
  
  .modal-footer-fixed {
    padding: 0.5rem 1.5rem; // iOS设备适当增加上下间距
  }
}

/* Android设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 1.5) {
  .buy-modal-mask {
    top: max(4vh, 32rpx); // Android设备调整顶部距离
    height: calc(100vh - max(4vh, 32rpx));
  }
  
  .modal-scroll-content {
    padding-bottom: max(9vh, 72rpx); // Android设备调整底部间距
  }
  
  .modal-footer-fixed {
    padding: 0.5rem 1.5rem; // Android设备调整上下间距
  }
}

/* 套餐卡片堆叠样式 */
.package-swiper-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0.2rem auto 1rem auto;
}

.package-swiper-inner {
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  position: relative;
  min-height: 16rem;
  padding: 0.2rem 0 0.1rem 0;
  -webkit-overflow-scrolling: touch;
  -webkit-tap-highlight-color: transparent;
}

.package-card-item {
  position: absolute;
  width: calc(100vw - 8vw);
  background: linear-gradient(135deg, #f8f9ff 60%, #e3e7fa 100%);
  border-radius: 0.5rem;
  box-shadow: 0 0.3rem 1.2rem rgba(248, 87, 87, 0.13);
  padding: 0;
  box-sizing: border-box;
  cursor: pointer;
  user-select: none;
  transition: transform 0.25s cubic-bezier(0.4, 0.0, 0.2, 1), opacity 0.25s ease;
  left: 50%;
  top: 0;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  transform-origin: center center;
  -webkit-backface-visibility: hidden;
  perspective: 1000;
  -webkit-perspective: 1000;
  will-change: transform, opacity;
}

.package-card-item.active {
  z-index: 10;
  opacity: 1;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0,0,0,0.10), 0.8rem 0.6rem 1.2rem -0.2rem rgba(102, 126, 234, 0.18);
}

.package-card-item.stacked {
  z-index: 8;
  background: linear-gradient(135deg, #e8ecf7 40%, #d1d9f0 100%) !important;
  box-shadow: 0 0.1rem 0.4rem rgba(102, 126, 234, 0.15);
  pointer-events: none;
}

.package-card-item.stacked .info-list {
  opacity: 0.6;
}

.package-index {
  width: calc(100vw - 8vw);
  text-align: center;
  color: #888;
  font-size: 0.95rem;
  margin: 0 auto;
  letter-spacing: 1px;
}

.swipeable-content {
  padding: 0;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}


.topup-loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.topup-loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.topup-loading-content .loading-spinner {
  width: 2rem;
  height: 2rem;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.topup-loading-content .loading-text {
  font-size: 1rem;
  color: #333;
  font-weight: 500;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Topup 占位内容样式 */
.topup-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 8rem;
  padding: 2rem;
}

.placeholder-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.placeholder-text {
  font-size: 1rem;
  color: #999;
  text-align: center;
}
</style>