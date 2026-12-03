<template>
  <view v-if="visible" class="package-detail-mask" :style="{ bottom: bottomInset }">
    <view class="package-detail-full">
      <view class="modal-header">
        <view class="back-button" @click="handleClose">
          <span class="iconfont icon-arrowleft"></span>
        </view>
        <text class="modal-title">{{ t('packageDetail.title') }}</text>
        <view class="header-spacer"></view>
      </view>

      <scroll-view scroll-y class="modal-scroll-content">
        <view v-if="loading" class="loading-container">
          <view class="loading-spinner"></view>
          <text class="loading-text">{{ t('common.loading') }}</text>
        </view>
        
        <template v-else>
          <view class="info-card">
            <view class="country-header">
              <view class="country-flag-wrapper">
                <image 
                  :src="countryFlag" 
                  class="country-flag"
                  mode="aspectFit"
                />
              </view>
              <text class="country-name">{{ countryName }}</text>
            </view>
            <view class="header-divider"></view>

            <view class="operator-section">
              <text class="operator-title">{{ operatorName }}</text>
              <view v-if="coveragesInfo && coveragesInfo.length > 1 && currentOperator && currentOperator.countries" class="info-row">
                <view class="info-label">
                  <span class="info-icon iconfont icon-banbengengxin"></span>{{ t('esim.coverage') }}
                </view>
                <view class="info-value coverage-value" @click="handleCoverageClick">
                  {{ coverageDisplayText }}
                </view>
              </view>
              <view class="info-row" v-if="coveragesInfo && coveragesInfo.length === 1" style="align-items: center;">
                <text><span class="info-icon iconfont icon-signal"></span>{{ t('moreInfo.network') }}</text>
                <view class="network-container">
                  <view class="network-list network-list-expanded">
                    <view v-for="(coverage, coverageIndex) in coveragesInfo" :key="coverageIndex" class="coverage-networks">
                      <view v-for="(network, networkIndex) in coverage.networks" :key="networkIndex" class="network-item">
                        <text class="network-name">{{ network.name }}</text>
                        <text v-for="(type, typeIndex) in network.types" :key="typeIndex" class="network-type">
                          {{ type.replace(/"/g, '') }}
                        </text>
                      </view>
                    </view>
                  </view>
                </view>
              </view>
              <view v-if="operatorImageUrl" class="operator-image-wrapper">
                <image 
                  :src="operatorImageUrl" 
                  class="operator-image"
                  mode="aspectFit"
                />
              </view>
            </view>
          </view>

          <view class="data-card">
            <view v-if="planTypeList.length > 0" class="plan-type-tabs">
              <view 
                v-for="planType in planTypeList" 
                :key="planType"
                class="plan-type-tab" 
                :class="{ active: activePlanType === planType }"
                @click="switchPlanType(planType)"
              >
                <text class="tab-text">{{ getPlanTypeLabel(planType) }}</text>
              </view>
            </view>

            <view v-if="hasBothDataTypes" class="data-tabs-section">
              <view class="data-tabs">
                <view 
                  class="data-tab" 
                  :class="{ active: activeDataTab === 'standard' }"
                  @click="switchDataTab('standard')"
                >
                  <text class="tab-text">{{ t('packageDetail.standard') }}</text>
                </view>
                <view 
                  class="data-tab" 
                  :class="{ active: activeDataTab === 'unlimited' }"
                  @click="switchDataTab('unlimited')"
                >
                  <text class="tab-text">{{ t('packageDetail.unlimited') }}</text>
                </view>
              </view>
            </view>

            <view v-if="operatorData && Object.keys(operatorData).length > 0" class="packages-section">
              <text class="section-title">{{ t('packageDetail.choosePackage') }}</text>
              
              <view 
                v-for="(group, groupIndex) in packageGroups" 
                :key="groupIndex"
                class="package-group"
              >
                <text class="group-title">{{ group.days }} {{ t('common.day') }}</text>
                <view class="package-list">
                  <view 
                    v-for="pkg in group.packages" 
                    :key="pkg.id"
                    class="package-card"
                    :class="{ 'package-card-selected': selectedPackage && selectedPackage.id === pkg.id }"
                    @click="handlePackageSelect(pkg)"
                  >
                    <text class="package-data">{{ pkg.data }}</text>
                    <view class="package-price-container">
                      <view v-if="pkg.discount_rate > 0" class="price-with-discount">
                        <text class="current-price">{{ formatPrice(pkg.discounted_price) }}</text>
                        <view class="price-bottom-row">
                          <text class="original-price">{{ formatPriceWithoutUnit(pkg.price) }}</text>
                          <view class="discount-badge">
                            <text class="discount-text">{{ formatDiscount(pkg.discount_rate) }}</text>
                          </view>
                        </view>
                      </view>
                      <text v-else class="package-price">{{ formatPrice(pkg.price) }}</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
            
            <view v-else class="empty-container">
              <text class="empty-text">{{ t('packageDetail.noPackages') }}</text>
            </view>
          </view>
        </template>
      </scroll-view>

      <!-- Never leave this button above the checkout: it only opens the checkout,
           it does not create/pay an order. The checkout has its own action bar. -->
      <view v-if="selectedPackage && !showSecureCheckoutModal" class="modal-footer-fixed">
        <view class="footer-price-container">
          <view class="price-info">
            <text class="footer-price-label">{{ t('order.price') }}</text>
            <view class="price-row">
              <template v-if="!isFirstOrder || !globalDiscount">
                <text class="footer-price has-discount">{{ formatPrice(getPackageFinalPrice(selectedPackage)) }}</text>
                <text v-if="selectedPackage.discount_rate > 0" class="original-price-footer">{{ formatPriceWithoutUnit(selectedPackage.price) }}</text>
                <text v-if="selectedPackage.discount_rate > 0" class="discount-text-footer">{{ formatDiscount(selectedPackage.discount_rate) }}</text>
              </template>
              <template v-else>
                <view class="price-with-discount-footer">
                  <text class="footer-price has-discount">{{ formatPrice(finalPrice) }}</text>
                  <text class="original-price-footer">{{ formatPriceWithoutUnit(selectedPackage.price) }}</text>
                  <text class="first-order-discount-text">{{ t('packageDetail.firstOrderDiscount', { discount: formatGlobalDiscount(globalDiscount) }) }}</text>
                </view>
              </template>
            </view>
          </view>
        </view>
        <button class="footer-btn" @click="handleBuyNow">{{ t('buyNow.purchase') }}</button>
      </view>
    </view>

    <SecureCheckoutModal
      v-if="showSecureCheckoutModal"
      :visible="showSecureCheckoutModal"
      :product-data="checkoutProductData"
      @close="handleSecureCheckoutClose"
      @order-completed="handleOrderCompleted"
    />
    
    <CoverageModal
      :visible="showCoverageModal"
      :countries="coverageCountriesWithNetworks"
      :title="coverageModalTitle"
      :show-networks="true"
      @close="showCoverageModal = false"
    />
  </view>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import { queryOperators } from '@/api/package.js'
import { checkLoginStatus, getUserInfo } from '@/api/auth.js'
import { 
  initGlobalDiscount, 
  handlePurchaseDiscountCheck, 
  checkUserOrderAndDiscount,
  calculateDiscountedPrice,
  fetchGlobalDiscount,
  checkUserHasOrdersStatus
} from '@/utils/discount.js'
import SecureCheckoutModal from '@/components/SecureCheckoutModal.vue'
import CoverageModal from '@/components/CoverageModal.vue'
import { useCheckoutBottomInset } from '@/utils/checkout-diagnostics.js'
import '@/static/fonts/iconfont.css'
import '@/static/fonts2/iconfont.css'
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  item: {
    type: Object,
    default: () => ({})
  },
  fromTab: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close', 'buy-now'])

const bottomInset = useCheckoutBottomInset()
const slug = ref('')
const countryName = ref('')
const countryFlag = ref('')
const loading = ref(false)
const operatorData = ref({})
const activePlanType = ref('')
const activeDataTab = ref('standard')
const selectedPackage = ref(null)
const isNetworkExpanded = ref(false)
const showSecureCheckoutModal = ref(false)
const showCoverageModal = ref(false)

// 折扣相关状态
const globalDiscount = ref(null) // 全局折扣信息
const isFirstOrder = ref(false) // 是否是第一笔订单

const planTypeList = computed(() => {
  if (!operatorData.value || Object.keys(operatorData.value).length === 0) {
    return []
  }
  return Object.keys(operatorData.value).filter(key => {
    const value = operatorData.value[key]
    return Array.isArray(value) && value.length > 0
  })
})

const getPackagesArray = (packages) => {
  return Array.isArray(packages) ? packages : []
}

const checkIsUnlimited = (pkg) => {
  return pkg.is_unlimited === true || 
         pkg.is_unlimited === 'true' || 
         pkg.is_unlimited === 1 ||
         pkg.is_unlimited === '1'
}

const currentOperator = computed(() => {
  if (!operatorData.value || !activePlanType.value || !operatorData.value[activePlanType.value]) {
    return null
  }
  
  const operators = operatorData.value[activePlanType.value]
  if (operators && operators.length > 0) {
    const mergedOperator = {
      ...operators[0],
      packages: []
    }
    
    operators.forEach(operator => {
      if (operator.packages && Array.isArray(operator.packages)) {
        mergedOperator.packages.push(...operator.packages)
      }
    })
    
    return mergedOperator
  }
  
  return null
})

const operatorName = computed(() => {
  return currentOperator.value?.title || ''
})

const coveragesInfo = computed(() => {
  if (!currentOperator.value || !currentOperator.value.coverages) {
    return []
  }
  return currentOperator.value.coverages || []
})

const operatorImageUrl = computed(() => {
  if (!currentOperator.value) {
    return ''
  }
  return currentOperator.value.image_url || ''
})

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

const shouldShowExpandButton = computed(() => {
  return totalNetworkCount.value > 5
})

const hasBothDataTypes = computed(() => {
  if (!currentOperator.value || !currentOperator.value.packages) {
    return false
  }
  
  const packages = getPackagesArray(currentOperator.value.packages)
  
  if (packages.length === 0) {
    return false
  }
  
  let hasStandard = false
  let hasUnlimited = false
  
  packages.forEach(pkg => {
    if (checkIsUnlimited(pkg)) {
      hasUnlimited = true
    } else {
      hasStandard = true
    }
  })
  
  return hasStandard && hasUnlimited
})

const getPackageDataText = (pkg) => {
  if (pkg.is_unlimited) {
    return t('packageDetail.unlimited')
  } else if (pkg.data) {
    return pkg.data
  } else if (pkg.title) {
    return pkg.title
  } else {
    return 'N/A'
  }
}

const packageGroups = computed(() => {
  if (!currentOperator.value || !currentOperator.value.packages) {
    return []
  }
  
  const packages = getPackagesArray(currentOperator.value.packages)
  
  if (packages.length === 0) {
    return []
  }
  
  const filteredPackages = packages.filter(pkg => {
    const isUnlimited = checkIsUnlimited(pkg)
    return activeDataTab.value === 'standard' ? !isUnlimited : isUnlimited
  })
  
  if (filteredPackages.length === 0) {
    return []
  }
  
  const grouped = {}
  filteredPackages.forEach(pkg => {
    const days = pkg.day || 0
    if (!grouped[days]) {
      grouped[days] = []
    }
    
    const price = parseFloat(pkg.price || pkg.net_price || 0)
    const discountRate = parseFloat(pkg.discount_rate || 0)
    const normalizedRate = discountRate > 1 ? discountRate / 100 : discountRate
    const discountedPrice = discountRate > 0
      ? parseFloat(pkg.discounted_price ?? (price * (1 - normalizedRate)))
      : price
    
    grouped[days].push({
      id: pkg.id || pkg.package_id,
      data: getPackageDataText(pkg),
      price: price,
      discounted_price: discountedPrice,
      discount_rate: discountRate,
      packageData: pkg
    })
  })
  
  return Object.keys(grouped)
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map(days => ({
      days: parseInt(days),
      packages: grouped[days]
    }))
})

const setActivePlanType = () => {
  if (planTypeList.value.length > 0) {
    activePlanType.value = planTypeList.value[0]
  }
}

const setCountryInfo = () => {
  if (currentOperator.value && currentOperator.value.countries && currentOperator.value.countries.length > 0) {
    const country = currentOperator.value.countries[0]
    countryName.value = country.title || country.city_name || ''
    countryFlag.value = country.image_url || ''
  } else if (props.item) {
    countryName.value = props.item.title || ''
    countryFlag.value = props.item.image?.url || props.item.image_url || ''
  }
}

const groupOperatorsByPlanType = (operatorsArray) => {
  const groupedData = {}
  operatorsArray.forEach(operator => {
    const planType = operator.plan_type || 'data'
    if (!groupedData[planType]) {
      groupedData[planType] = []
    }
    groupedData[planType].push(operator)
  })
  return groupedData
}

const parseOperatorsData = (result) => {
  if (result.data && typeof result.data === 'object' && !Array.isArray(result.data)) {
    const keys = Object.keys(result.data)
    const hasMultiplePlanTypes = keys.length > 1 || (keys.length === 1 && keys[0] !== 'data')
    
    if (hasMultiplePlanTypes) {
      const processedData = {}
      keys.forEach(key => {
        const value = result.data[key]
        if (Array.isArray(value) && value.length > 0) {
          processedData[key] = value
        }
      })
      operatorData.value = processedData
      setActivePlanType()
      return null
    } else if (result.data.data && Array.isArray(result.data.data)) {
      return result.data.data
    } else {
      operatorData.value = result.data
      setActivePlanType()
      return null
    }
  } else if (result.data && Array.isArray(result.data)) {
    return result.data
  } else {
    operatorData.value = result
    setActivePlanType()
    return null
  }
}

const fetchOperatorData = async () => {
  if (!slug.value) {
    loading.value = false
    return
  }
  
  loading.value = true
  try {
    const result = await queryOperators(slug.value)
    
    if (result && typeof result === 'object') {
      const operatorsArray = parseOperatorsData(result)
      
      if (operatorsArray === null) {
        return
      }
      
      operatorData.value = groupOperatorsByPlanType(operatorsArray)
      setActivePlanType()
      setCountryInfo()
    } else {
      operatorData.value = {}
    }
  } catch (error) {
    console.error('获取运营商数据失败:', error)
    operatorData.value = {}
  } finally {
    loading.value = false
  }
}

const switchPlanType = (planType) => {
  activePlanType.value = planType
  activeDataTab.value = 'standard'
  selectedPackage.value = null
}

const getPlanTypeLabel = (planType) => {
  if (!planType || typeof planType !== 'string') {
    return ''
  }
  
  const planTypeMap = {
    'data': t('packageDetail.data'),
    'data-voice-text': t('moreInfo.dataSmsVoice'),
    'data-voice': t('moreInfo.dataSmsVoice'),
    'data-text': t('moreInfo.dataSmsVoice'),
    'voice': t('moreInfo.voiceOnly'),
    'text': t('moreInfo.smsOnly')
  }
  
  if (planTypeMap[planType]) {
    return planTypeMap[planType]
  }
  
  return planType
    .split('-')
    .map(word => {
      if (word === 'data') return t('packageDetail.data')
      if (word === 'voice') return t('moreInfo.voiceOnly')
      if (word === 'text') return t('moreInfo.smsOnly')
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

const getFirstPackage = () => {
  if (packageGroups.value.length > 0) {
    const firstGroup = packageGroups.value[0]
    if (firstGroup.packages && firstGroup.packages.length > 0) {
      return firstGroup.packages[0]
    }
  }
  return null
}

const switchDataTab = (tab) => {
  activeDataTab.value = tab
  selectedPackage.value = null
}

const formatPrice = (price) => {
  if (!price) return '$0.00 USD'
  return `$${parseFloat(price).toFixed(2)} USD`
}

const formatPriceWithoutUnit = (price) => {
  if (!price) return '$0.00'
  return `$${parseFloat(price).toFixed(2)}`
}

const getPackageFinalPrice = (pkg) => {
  if (!pkg) return 0
  if (pkg.discounted_price !== undefined && pkg.discounted_price !== null) {
    return pkg.discounted_price
  }
  const price = Number(pkg.price || 0)
  const rawRate = Number(pkg.discount_rate || 0)
  const rate = rawRate > 1 ? rawRate / 100 : rawRate
  return rate > 0 ? price * (1 - rate) : price
}

// 格式化套餐折扣（折扣值如 0.1 表示 10%折扣，显示为 9折）
const formatDiscount = (discountValue) => {
  const rawValue = Number(discountValue || 0)
  const normalizedValue = rawValue > 1 ? rawValue / 100 : rawValue
  if (!normalizedValue || normalizedValue <= 0 || normalizedValue >= 1) return ''
  const locale = getLocale()
  
  if (locale === 'zh-CN' || locale === 'zh-TW') {
    // 中文显示：xx折（例如：9折）
    // discountValue 是折扣值（如 0.1 表示 10%折扣），需要转换为折数（如 9折）
    // 折数 = (1 - discountValue) * 10
    const discount = (1 - normalizedValue) * 10
    const formatted = discount % 1 === 0 
      ? discount.toFixed(0) 
      : discount.toFixed(2).replace(/\.?0+$/, '')
    return `${formatted}折`
  } else {
    // 英文显示：xx% off（例如：10% off）
    const percentage = normalizedValue * 100
    const formattedPercentage = percentage % 1 === 0 
      ? percentage.toFixed(0) 
      : percentage.toFixed(2).replace(/\.?0+$/, '')
    return `${formattedPercentage}% off`
  }
}

// 格式化全局折扣（折扣值如 0.95 表示 95折，直接显示为 95折）
const formatGlobalDiscount = (discountValue) => {
  if (!discountValue || discountValue <= 0 || discountValue >= 1) return ''
  const locale = getLocale()
  
  if (locale === 'zh-CN' || locale === 'zh-TW') {
    // 中文显示：xx折（例如：95折）
    // discountValue 直接就是折数（如 0.95 表示 95折）
    const discount = discountValue * 100
    const formatted = discount % 1 === 0 
      ? discount.toFixed(0) 
      : discount.toFixed(2).replace(/\.?0+$/, '')
    return `${formatted}折`
  } else {
    // 英文显示：xx% off（例如：5% off）
    // 全局折扣 0.95 表示 95折，即 5% 折扣
    const percentage = (1 - discountValue) * 100
    const formattedPercentage = percentage % 1 === 0 
      ? percentage.toFixed(0) 
      : percentage.toFixed(2).replace(/\.?0+$/, '')
    return `${formattedPercentage}% off`
  }
}

const handleClose = () => {
  emit('close')
}

const toggleNetworkExpand = () => {
  isNetworkExpanded.value = !isNetworkExpanded.value
}
const getOrderStatusCacheKey = (userId) => {
  return `user_order_status_${userId}`
}

const getCachedOrderStatus = (userId) => {
  if (!userId) return null
  try {
    const cache = uni.getStorageSync(getOrderStatusCacheKey(userId))
    return cache === true || cache === false ? cache : null
  } catch (error) {
    console.error('获取订单状态缓存失败:', error)
    return null
  }
}

const setCachedOrderStatus = (userId, hasOrders) => {
  if (!userId) return
  try {
    uni.setStorageSync(getOrderStatusCacheKey(userId), hasOrders)
  } catch (error) {
    console.error('设置订单状态缓存失败:', error)
  }
}

const clearCachedOrderStatus = (userId) => {
  if (!userId) return
  try {
    uni.removeStorageSync(getOrderStatusCacheKey(userId))
  } catch (error) {
    console.error('清除订单状态缓存失败:', error)
  }
}
const isFromPopularOrLocal = computed(() => {
  return props.fromTab === 'popular' || props.fromTab === 'local'
})

const coverageDisplayText = computed(() => {
  if (!currentOperator.value || !currentOperator.value.countries) {
    return ''
  }
  const count = currentOperator.value.countries.length
  return t('packageDetail.countriesAndNetworks', { count })
})

const coverageCountriesWithNetworks = computed(() => {
  if (!currentOperator.value || !currentOperator.value.countries) {
    return []
  }
  return currentOperator.value.countries.map(country => {
    const coverage = coveragesInfo.value.find(c => c.country_id === country.id)
    return {
      ...country,
      networks: coverage?.networks || []
    }
  })
})

const coverageModalTitle = computed(() => {
  return t('packageDetail.countriesAndNetworksTitle') || 'Countries and Networks'
})

const handleCoverageClick = () => {
  if (currentOperator.value && currentOperator.value.countries) {
    showCoverageModal.value = true
  }
}

const handlePackageSelect = async (pkg) => {
  if (selectedPackage.value && selectedPackage.value.id === pkg.id) {
    selectedPackage.value = null
    isFirstOrder.value = false
    globalDiscount.value = null
  } else {
    selectedPackage.value = pkg
    if (!checkLoginStatus()) {
      isFirstOrder.value = false
      globalDiscount.value = null
      return
    }
    const userInfo = getUserInfo()
    if (!userInfo || !userInfo.id) {
      isFirstOrder.value = false
      globalDiscount.value = null
      return
    }
    const cachedHasOrders = getCachedOrderStatus(userInfo.id)
    let hasOrders = cachedHasOrders
    if (cachedHasOrders === null) {
      hasOrders = await checkUserHasOrdersStatus(userInfo.id)
      setCachedOrderStatus(userInfo.id, hasOrders)
    }
    
    const isFirstOrderValue = !hasOrders
    if (isFirstOrderValue) {
      const discount = await fetchGlobalDiscount()
      isFirstOrder.value = true
      globalDiscount.value = discount
    } else {
      isFirstOrder.value = false
      globalDiscount.value = null
    }
  }
}

const finalPrice = computed(() => {
  if (!selectedPackage.value) {
    return null
  }
  const basePrice = selectedPackage.value.discounted_price || selectedPackage.value.price
  if (isFirstOrder.value && globalDiscount.value !== null && globalDiscount.value > 0) {
    return calculateDiscountedPrice(basePrice, globalDiscount.value)
  }
  return basePrice
})

// 计算原价（应用套餐折扣后的价格，但不应用全局折扣）
const originalPriceAfterPackageDiscount = computed(() => {
  if (!selectedPackage.value || !selectedPackage.value.packageData) {
    return null
  }
  const pkg = selectedPackage.value.packageData
  const discountRate = parseFloat(pkg.discount_rate || 0)
  const originalPrice = parseFloat(pkg.price || 0)
  return discountRate > 0 ? pkg.discounted_price : originalPrice
})

const checkoutProductData = computed(() => {
  if (!selectedPackage.value || !selectedPackage.value.packageData || !currentOperator.value) {
    return null
  }
  
  const pkg = selectedPackage.value.packageData
  const operator = currentOperator.value
  
  const coverage = operator.countries && operator.countries.length > 0
    ? operator.countries.map(c => c.title || c.city_name).join(', ')
    : countryName.value
  
  const packageId = pkg.id || pkg.package_id
  // 使用计算后的最终价格
  const finalPriceValue = finalPrice.value || originalPriceAfterPackageDiscount.value
  return {
    id: packageId,
    title: pkg.title || getPackageDataText(pkg),
    data: getPackageDataText(pkg),
    validity: pkg.day || 0,
    price: finalPriceValue,
    originalPrice: originalPriceAfterPackageDiscount.value, // 原价（用于显示）
    globalDiscount: isFirstOrder.value && globalDiscount.value ? globalDiscount.value : null, // 全局折扣率
    isFirstOrder: isFirstOrder.value, // 是否是第一笔订单
    operator: {
      ...operator,
      countries: operator.countries || [],
      coverages: operator.coverages || [],
      packages: operator.packages || []
    },
    countries: operator.countries || [],
    coverage: coverage,
    region: coverage,
    text: pkg.text || false,
    voice: pkg.voice || false,
    is_unlimited: pkg.is_unlimited || false
  }
})

const handleBuyNow = async () => {
  const { checkLoginStatus } = await import('@/api/auth.js')
  
  let packageData = null
  if (selectedPackage.value && selectedPackage.value.packageData) {
    packageData = selectedPackage.value.packageData
  } else {
    const firstPackage = getFirstPackage()
    if (firstPackage && firstPackage.packageData) {
      packageData = firstPackage.packageData
    }
  }
  
  if (!packageData) {
    return
  }
  
  if (!checkLoginStatus()) {
    uni.showToast({
      title: t('common.userNotLogin') || '请先登录',
      icon: 'none',
      duration: 2000
    })
    
    uni.setStorageSync('login_redirect', '/pages/index/index')
    
    uni.navigateTo({
      url: '/pages/login/login'
    })
    return
  }
  
  if (!checkoutProductData.value) {
    return
  }
  
  showSecureCheckoutModal.value = true
}

const handleSecureCheckoutClose = () => {
  showSecureCheckoutModal.value = false
  // 只关闭 SecureCheckoutModal，保持 PackageDetail 打开
}

const handleOrderCompleted = () => {
  // 支付成功后，只关闭 SecureCheckoutModal 的可见内容
  // 但保持 SecureCheckoutModal 打开，以便显示 OrderCompletedModal
  // OrderCompletedModal 关闭时会通过 SecureCheckoutModal 的 close 事件通知
  // 这里不需要立即关闭，让 OrderCompletedModal 显示出来
  const userInfo = getUserInfo()
  if (userInfo && userInfo.id) {
    setCachedOrderStatus(userInfo.id, true)
  }
  if (selectedPackage.value) {
    isFirstOrder.value = false
    globalDiscount.value = null
  }
}

watch(() => currentOperator.value, (newOperator) => {
  if (!newOperator || !newOperator.packages) {
    return
  }
  
  const packages = getPackagesArray(newOperator.packages)
  if (packages.length === 0) {
    return
  }
  
  if (!hasBothDataTypes.value) {
    const firstPackage = packages[0]
    activeDataTab.value = checkIsUnlimited(firstPackage) ? 'unlimited' : 'standard'
  }
}, { immediate: true })

watch(() => props.visible, async (newVal) => {
  if (newVal && props.item) {
    selectedPackage.value = null
    activeDataTab.value = 'standard' // 重置为默认的 standard tab
    slug.value = props.item.slug || ''
    countryName.value = props.item.title || ''
    countryFlag.value = props.item.image?.url || props.item.image_url || ''
    await fetchGlobalDiscount()
    if (slug.value) {
      fetchOperatorData()
    } else {
      loading.value = false
    }
  } else if (!newVal) {
    selectedPackage.value = null
    activeDataTab.value = 'standard'
    isFirstOrder.value = false
    globalDiscount.value = null
  }
}, { immediate: true })

const updateDiscountInfo = async () => {
  if (!props.visible) return
  
  if (checkLoginStatus()) {
    const userInfo = getUserInfo()
    if (!userInfo || !userInfo.id) {
      isFirstOrder.value = false
      globalDiscount.value = null
      return
    }
    const cachedHasOrders = getCachedOrderStatus(userInfo.id)
    let hasOrders = cachedHasOrders
    if (cachedHasOrders === null) {
      hasOrders = await checkUserHasOrdersStatus(userInfo.id)
      setCachedOrderStatus(userInfo.id, hasOrders)
    }
    if (selectedPackage.value) {
      const isFirstOrderValue = !hasOrders
      if (isFirstOrderValue) {
        const discount = await fetchGlobalDiscount()
        isFirstOrder.value = true
        globalDiscount.value = discount
      } else {
        isFirstOrder.value = false
        globalDiscount.value = null
      }
    }
  } else {
    const userInfo = getUserInfo()
    if (userInfo && userInfo.id) {
      clearCachedOrderStatus(userInfo.id)
    }
    isFirstOrder.value = false
    globalDiscount.value = null
  }
}

onMounted(() => {
  uni.$on('loginStatusChanged', async () => {
    updateDiscountInfo()
  })
  uni.$on('orderStatusChanged', async () => {
    updateDiscountInfo()
  })
})

onUnmounted(() => {
  uni.$off('loginStatusChanged')
  uni.$off('orderStatusChanged')
})
</script>

<style lang="scss" scoped>
.package-detail-mask {
  position: fixed;
  left: 0; 
  top: 0;
  right: 0; 
  bottom: calc(60px + env(safe-area-inset-bottom, 0px));
  width: 100vw;
  height: auto;
  min-height: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 9999;
  display: flex;
  align-items: stretch;
  justify-content: center;
}

.package-detail-full {
  width: 100vw;
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
  overflow: hidden;
  background: #f5f5f5;
  border-radius: 0;
  display: flex;
  flex-direction: column;
  position: relative;
  max-width: 600px;
  margin: 0 auto;
  padding-top: max(env(safe-area-inset-top, 0px), 2rem);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(0.5rem, 10rpx) max(1.5rem, 30rpx);
  background: white;
  border-bottom: 1rpx solid #e0e0e0;
  position: sticky;
  top: 0;
  z-index: 10;
  /* 为iPhone状态栏预留额外空间 */
  // margin-top: env(safe-area-inset-top, 0);
}

.back-button {
  width: max(8vw, 40rpx);
  height: max(8vw, 40rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.back-button .iconfont {
  font-size: max(1.5rem, 36rpx);
  color: #1a1a1a;
}

.modal-title {
  font-size: max(1.125rem, 28rpx);
  color: #1a1a1a;
  font-weight: 600;
  text-align: center;
  flex: 1;
}

.header-spacer {
  width: max(8vw, 40rpx);
}

.modal-scroll-content {
  flex: 1 1 auto;
  height: 0;
  min-height: 0;
  box-sizing: border-box;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-top: max(2vh, 16rpx);
  padding-bottom: max(4vh, 32rpx);
  -webkit-overflow-scrolling: touch;
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.modal-scroll-content.has-footer {
  padding-bottom: max(calc(4vh + 120rpx + env(safe-area-inset-bottom, 0px)), calc(32rpx + 120rpx + env(safe-area-inset-bottom, 0px)));
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 60rpx) 0;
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

.info-card {
  background: white;
  border-radius: max(0.5rem, 10rpx);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  margin: 0 max(4vw, 24rpx) max(2vh, 16rpx) max(4vw, 24rpx);
  overflow: hidden;
  padding: max(2vh, 16rpx) max(4vw, 24rpx);
}

.data-card {
  background: white;
  border-radius: max(0.5rem, 10rpx);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
  margin: 0 max(4vw, 24rpx) max(2vh, 16rpx) max(4vw, 24rpx);
  padding: max(2vh, 16rpx) max(4vw, 24rpx);
}

.country-header {
  display: flex;
  align-items: center;
  gap: max(2vw, 16rpx);
  padding: 0;
  margin-bottom: max(2vh, 16rpx);
}

.country-flag-wrapper {
  width: max(3rem, 60rpx);
  height: max(2rem, 40rpx);
  border-radius: 4rpx;
  overflow: hidden;
}

.country-flag {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.country-name {
  font-size: max(1.125rem, 28rpx);
  color: #1a1a1a;
  font-weight: 600;
}

.header-divider {
  height: 2rpx;
  background: #e0e0e0;
  margin: 0 0 max(2vh, 16rpx);
}

.operator-section {
  padding: 0;
}

.operator-title {
  display: block;
  font-size: max(1.5rem, 36rpx);
  color: #1a1a1a;
  font-weight: 700;
}

.operator-image-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.operator-image {
  max-width: 100%;
  max-height: max(20vh, 200rpx);
  border-radius: max(0.5rem, 10rpx);
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255,255,255,0.18);
  padding: max(0.5rem, 10rpx) 0;
  font-size: max(1.1rem, 28rpx);
  font-weight: 400;
  width: 100%;
}

.info-row:last-child {
  border-bottom: none;
}

.info-row > text {
  flex-shrink: 0;
  white-space: nowrap;
}


.network-container {
  display: flex;
  align-items: flex-start;
  gap: max(0.8rem, 16rpx);
  flex: 1;
  min-width: 0;
  justify-content: flex-end;
}

.network-list {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: max(0.3rem, 6rpx);
  flex: 1;
  max-height: max(8rem, 160rpx);
  overflow: hidden;
  transition: max-height 0.3s ease;
  text-align: right;
}

.network-list-expanded {
  max-height: max(20rem, 400rpx);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: #d0d0d0 #f0f0f0;
}

.network-list-expanded::-webkit-scrollbar {
  width: 6rpx;
}

.network-list-expanded::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 3rpx;
  margin: max(0.2rem, 4rpx) 0;
}

.network-list-expanded::-webkit-scrollbar-thumb {
  background: #d0d0d0;
  border-radius: 3rpx;
  border: 1rpx solid #f0f0f0;
}

.coverage-networks {
  display: flex;
  flex-direction: column;
  gap: max(0.2rem, 4rpx);
  width: 100%;
}

.info-label {
  display: flex;
  align-items: center;
  font-weight: 400;
  font-size: max(0.9rem, 22rpx);
  letter-spacing: 1px;
}

.info-icon {
  margin-right: max(0.5rem, 10rpx);
  font-size: max(1rem, 24rpx);
}

.info-value {
  font-weight: 500;
  font-size: max(1.1rem, 28rpx);
  text-align: right;
}

.coverage-value {
  border: 1px dashed #000000;
  padding: max(0.2rem, 4rpx) max(0.5rem, 10rpx);
  border-radius: max(0.3rem, 6rpx);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: max(0.875rem, 22rpx);
}

.coverage-value:active {
  background-color: rgba(0, 0, 0, 0.05);
  transform: scale(0.98);
}

.network-item {
  display: flex;
  align-items: center;
  gap: max(0.4rem, 8rpx);
  justify-content: flex-end;
  flex-wrap: nowrap;
}

.network-name {
  font-size: max(1rem, 26rpx);
  font-weight: 500;
  color: #1a1a1a;
}

.network-type {
  background: linear-gradient(135deg, #f8f9ff 0%, #e3e7fa 100%);
  color: #667eea;
  font-size: max(0.8rem, 20rpx);
  padding: max(0.1rem, 2rpx) max(0.4rem, 8rpx);
  border-radius: max(0.3rem, 6rpx);
  font-weight: 500;
  border: 1rpx solid rgba(102, 126, 234, 0.2);
}

.network-expand-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: max(2rem, 40rpx);
  height: max(2rem, 40rpx);
  background: #f5f5f5;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  align-self: center;
  margin-top: max(0.2rem, 4rpx);
}

.network-expand-btn:active {
  transform: scale(0.95);
  background: #e0e0e0;
}

.network-expand-btn .iconfont {
  font-size: max(0.8rem, 20rpx);
  color: #666;
  transition: transform 0.2s ease;
}

.compatibility-button {
  width: 100%;
  background: #ff6b35;
  border-radius: 12rpx;
  padding: max(2vh, 16rpx) max(3vw, 24rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: max(1vw, 8rpx);
  margin-bottom: max(3vh, 24rpx);
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
    opacity: 0.9;
  }
}

.button-icon {
  font-size: max(1.25rem, 30rpx);
  line-height: 1;
}

.button-text {
  font-size: max(1rem, 26rpx);
  color: white;
  font-weight: 500;
}

.data-header {
  margin-bottom: max(2vh, 16rpx);
}

.data-title {
  display: block;
  font-size: max(1.125rem, 28rpx);
  color: #1a1a1a;
  font-weight: 600;
  text-align: center;
  margin-bottom: max(0.5vh, 4rpx);
}

.data-underline {
  height: 2rpx;
  background: #1a1a1a;
  width: 100%;
  margin-bottom: max(2vh, 16rpx);
}

.plan-type-tabs {
  display: flex;
  gap: 0;
  margin-bottom: max(2vh, 16rpx);
  border-bottom: 1rpx solid #e0e0e0;
  position: relative;
}

.plan-type-tab {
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

.data-tabs-section {
  margin-bottom: max(2vh, 16rpx);
}

.data-tabs {
  display: flex;
  gap: max(1vw, 8rpx);
  background: white;
  border-radius: 12rpx;
  padding: max(0.5vh, 4rpx);
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.data-tab {
  flex: 1;
  padding: max(0.7vh, 12rpx) max(2vw, 16rpx);
  text-align: center;
  border-radius: 8rpx;
  transition: all 0.3s ease;
  cursor: pointer;
  
  &.active {
    background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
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
  
  .plan-type-tab.active & {
    color: #1a1a1a;
    font-weight: 500;
  }
  
  .data-tab.active & {
    color: white;
  }
}

.packages-section {
  margin-top: max(2vh, 16rpx);
}

.section-title {
  display: block;
  font-size: max(1.125rem, 28rpx);
  color: #1a1a1a;
  font-weight: 600;
  margin-bottom: max(2vh, 16rpx);
}

.package-group {
  margin-bottom: max(3vh, 24rpx);
}

.group-title {
  display: block;
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 600;
  margin-bottom: max(1.5vh, 12rpx);
}

.package-list {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 8rpx);
}

.package-card {
  background: white;
  border: 1rpx solid #e0e0e0;
  border-radius: 16rpx;
  padding: max(2vh, 16rpx) max(3vw, 24rpx);
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  cursor: pointer;
  
  &:active {
    background: #f8f8f8;
    transform: scale(0.98);
  }
}

.package-card-selected {
  border: 2rpx solid #764ba2;
  box-shadow: 0 4rpx 12rpx rgba(118, 75, 162, 0.3);
}

.package-data {
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
}

.package-price-container {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: max(0.5vh, 4rpx);
}

.package-price {
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
}

.price-with-discount {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: max(0.3rem, 6rpx);
}

.price-with-discount-footer{
  display: flex;
  flex-direction: column;
  gap: max(0.3rem, 6rpx);
}

.first-order-discount-text {
  font-size: max(0.75rem, 18rpx);
  color: #d81e06;
  font-weight: 500;
  line-height: 1.2;
}

.price-bottom-row {
  display: flex;
  align-items: center;
  gap: max(1vw, 8rpx);
  justify-content: flex-end;
}

.current-price {
  font-size: max(1rem, 26rpx);
  color: #d81e06;
  font-weight: 600;
}

.original-price {
  font-size: max(0.75rem, 20rpx);
  color: #999;
  text-decoration: line-through;
  font-weight: 400;
}

.discount-badge {
  background: #ffe5e5;
  border-radius: max(0.25rem, 6rpx);
  padding: 0 max(1vw, 8rpx);
}

.discount-text {
  font-size: max(0.75rem, 20rpx);
  color: #d81e06;
  font-weight: 500;
}

.empty-container {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 60rpx) 0;
}

.empty-text {
  font-size: max(1rem, 26rpx);
  color: #999;
}

.modal-footer-fixed {
  background: #f3f3f3;
  border-top: 1px solid #ddd;
  box-sizing: border-box;
  width: 100%;
  min-height: 88rpx;
  padding: 12rpx 24rpx calc(12rpx + env(safe-area-inset-bottom, 0px));
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  flex-shrink: 0;
  z-index: 10;
  box-shadow: 0 -2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.footer-price-container {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: max(0.3rem, 6rpx);
  flex: 1;
}

.price-info {
  display: flex;
  flex-direction: column;
  gap: max(0.3rem, 6rpx);
  width: 100%;
}

.footer-price-label {
  color: #666;
  font-size: 22rpx;
}

.price-row {
  display: flex;
  align-items: center;
  gap: max(0.5rem, 10rpx);
  flex-wrap: wrap;
}

.footer-price {
  font-size: max(1.1rem, 28rpx);
  font-weight: 600;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}

.footer-price.has-discount {
  color: #d81e06;
}

.original-price-footer {
  font-size: max(0.85rem, 20rpx);
  color: #999;
  text-decoration: line-through;
  font-weight: 400;
}

.discount-badge-footer {
  background: linear-gradient(135deg, #ffe5e5 0%, #ffcccc 100%);
  border-radius: max(0.25rem, 6rpx);
  padding: max(0.2rem, 4rpx) max(0.6rem, 12rpx);
  border: 1rpx solid #ff9999;
}

.discount-text-footer {
  font-size: max(0.75rem, 18rpx);
  color: #d81e06;
  font-weight: 500;
}

.footer-btn {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: max(0.5rem, 10rpx);
  font-size: max(1rem, 20rpx);
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: max(0.5rem, 10rpx);
  min-width: max(6rem, 150rpx);
  min-height: 72rpx;
  justify-content: center;
  flex-shrink: 0;
  margin-right: 0;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  position: relative;
  z-index: 10;
  user-select: none;
  -webkit-user-select: none;
  pointer-events: auto;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  min-height: 44px;
  padding: 0 max(1rem, 20rpx);
  touch-action: manipulation;
  -ms-touch-action: manipulation;
  
  &:active {
    background: linear-gradient(135deg, #4e5bc6 0%, #5e377e 100%);
    transform: scale(0.98);
  }
}
</style>
