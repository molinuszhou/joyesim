<template>
  <view class="modal-overlay" :class="{ 'high-z-index': highZIndex }" v-if="visible" @click="handleOverlayClick">
    <view class="modal-content-wrapper">
    <scroll-view 
      class="modal-content" 
        :class="{ 'has-footer': selectedTopupPlan }"
      ref="modalContent" 
      @click.stop
      @scroll="handleScroll"
      scroll-y="true"
      :scroll-top="scrollTop"
      scroll-with-animation="true"
    >
      <!-- 顶部导航 -->
      <view class="modal-header">
        <view class="header-left" @click="handleClose">
          <text class="back-icon iconfont icon-arrowleft"></text>
        </view>
        <text class="header-title">{{ t('esim.details') }}</text>
        <view class="header-right" @click="handleMoreClick">
          <text class="more-icon">⋯</text>
        </view>
      </view>

      <!-- eSIM信息区域 -->
      <view class="esim-info-section-container">
        <view class="esim-info-section">
            <view class="info-left">
            <view class="info-row">
              <text class="info-label">{{ t('esim.iccidNumber') }}</text>
              <text class="copy-icon iconfont icon-fuzhi"></text>
            </view>
            <text class="iccid-number">{{ esimData?.sims[0].iccid }}</text>
            <view class="info-row">
              <text class="info-label">{{ t('esim.coverage') }}</text>
            </view>
            <view 
              v-if="shouldShowCoverageClickable" 
              class="coverage-value coverage-clickable" 
              @click="handleCoverageClick"
            >
              {{ coverageDisplayText }}
            </view>
            <text v-else class="coverage-area">{{ coverageDisplayText }}</text>
          </view>
          
          <view class="esim-card-visual">
            <view class="card-right-section">
              <view class="chip-image"  :style="{ backgroundImage: `url(${productData?.operator? productData.operator.image_url : productData?.image_url})` , 
                backgroundSize: 'contain',backgroundPosition: 'center',backgroundRepeat: 'no-repeat' }"></view>
              <!-- <image 
                class="chip-image" 
                src="https://cdn.airalo.com/images/030f0576-f611-4eee-bba5-eb90a994c4ff.png"
                mode="aspectFit"
              ></image> -->
            </view>
          </view>
        </view>
        <view class="show-more-btn" @click="handleShowMore">
          <text class="show-more-text-top">{{ t('esim.showMore') }}</text>
        </view>
      </view>

      <!-- 警告信息 -->
      <view class="warning-section">
        <view class="warning-item">
          <view class="warning-icon iconfont icon-gaojing"></view>
          <text class="warning-text">{{ t('esim.warningInstallOnce') }}</text>
        </view>
        <!-- <view class="warning-item">
          <view class="warning-icon iconfont icon-gaojing"></view>
          <text class="warning-text">{{ t('esim.warningActivateBy') }}</text>
        </view> -->
      </view>

      <!-- 安装eSIM -->
      <view class="install-section">
        <text class="section-title">{{ t('esim.installEsim') }}</text>
        <view class="install-options">
          <!-- <view class="install-option">
            <text class="download-icon iconfont icon-xiazai"></text>
            <text class="device-text">{{ t('esim.androidDevice') }}</text>
            <text class="arrow-icon iconfont icon-arrowright"></text>
          </view> -->
          <view class="install-option" @click="handleShowIOSInstallModal">
            <text class="download-icon iconfont icon-xiazai"></text>
            <text class="device-text">{{ t('esim.iosDevice') }}</text>
            <text class="arrow-icon iconfont icon-arrowright"></text>
          </view>
        </view>
      </view>

      <!-- 使用情况 -->
      <view class="usage-section">
        <view class="usage-header">
          <text class="section-title">{{ t('esim.usage') }}</text>
          <text class="filter-icon iconfont icon-shiyongqingkuang"></text>
        </view>
        
        <view class="data-usage-section">
          <view class="data-gauge">
            <view class="gauge-circle" :style="{ background: dataUsageRatio === 0 ? '#e0e0e0' : `conic-gradient(${gaugeColor} 0deg, ${gaugeColor} ${gaugeFillAngle}deg, #e0e0e0 ${gaugeFillAngle}deg, #e0e0e0 360deg)` }">
              <text class="gauge-text">{{ formattedRemaining }}</text>
              <text class="gauge-label">{{ t('esim.remainingData') }}</text>
            </view>
          </view>
          <view class="data-details">
            <view class="data-row">
              <text class="data-label">{{ t('esim.usedData') }}</text>
              <text class="usage-data-value">{{ formattedUsed }}</text>
            </view>
            <view class="data-row">
              <text class="data-label">{{ t('esim.totalData') }}</text>
              <text class="usage-data-value">{{ formattedTotal }}</text>
            </view>
          </view>
        </view>
        
        <view class="low-data-notification">
          <view class="notification-header">
            <text class="bell-icon iconfont icon-tongzhi"></text>
            <text class="notification-title">{{ t('esim.lowDataNotification') }}</text>
          </view>
                      <text class="notification-text">{{ t('esim.notificationPermissionDisabled') }}</text>
        </view>
      </view>

      <!-- 我的套餐 -->
      <view class="my-plan-section">
        <view class="plan-header">
          <view class="plan-title-section">
            <text class="section-title package-section-title">{{ t('esim.myPlan') }}</text>
            <view class="status-tag" :class="currentStatusClass">
              <text class="status-text">{{ t(currentStatusI18nKey) }}</text>
            </view>
          </view>
          <text class="stack-icon iconfont icon-taocan"></text>
        </view>
        
        <view class="plan-details">
          <view class="plan-detail-row" v-if="planDetailsForDisplay?.expired_at">
            <text class="detail-icon iconfont icon-youxiaoqi"></text>
            <text class="detail-label">{{ t('esim.expiration') }}</text>
            <text class="detail-value">{{ formatExpirationDate(planDetailsForDisplay?.expired_at) }}</text>
          </view>
          <view class="plan-detail-row">
            <text class="detail-icon iconfont icon-youxiaoqi"></text>
            <text class="detail-label">{{ hasTopup ? t('esim.remainingValidity') : t('esim.validity') }}</text>
            <text class="detail-value">{{ planDetailsForDisplay?.package?.day ?? currentPackageData?.package?.day ?? esimData?.validity }} {{ t('common.day') }}</text>
          </view>
          <view class="plan-detail-row">
            <text class="detail-icon iconfont icon-a-shangchuanxiazai"></text>
            <text class="detail-label">{{ hasTopup ? t('esim.totalDataAmount') : t('esim.data') }}</text>
            <text class="detail-value">{{ planDetailsForDisplay?.package?.data ?? currentPackageData?.package?.data ?? esimData?.data }}</text>
          </view>
        </view>
        
        <!-- 显示更多按钮 -->
        <view v-if="showMoreButton" class="show-more-packages-btn" @click="handleTogglePackageHistory">
          <text class="show-more-text">{{ showPackageHistory ? t('esim.collapse') : t('esim.showMore') }}</text>
        </view>
        
        <!-- 套餐历史记录下拉区域 -->
        <view v-if="showMoreButton && showPackageHistory" class="package-history-dropdown">
          <view 
            v-for="(item, index) in packageHistoryItems" 
            :key="index"
            class="pkg-history-item"
            @click="handleSelectPackage(item.originalIndex)"
          >
            <view class="pkg-history-main">
              <view class="pkg-history-left">
                <view class="pkg-history-detail">
                  <text class="pkg-history-validity">{{ getUsagePackage(item.usage)?.day ?? '-' }} {{ t('common.day') }} - {{ t('esim.validity') }}</text>
                </view>
                <view class="pkg-history-detail">
                  <text class="pkg-history-data">{{ getUsagePackage(item.usage)?.data ?? '-' }} - {{ t('esim.data') }}</text>
                </view>
              </view>
              <view class="pkg-history-right">
                <view class="pkg-status-tag" :class="getPackageStatusClass(item.usage?.status)">
                  <text class="pkg-status-text">{{ t(getPackageStatusI18nKey(item.usage?.status)) }}</text>
                </view>
              </view>
            </view>
            <view v-if="item.usage?.expired_at || item.usage?.expires_at" class="pkg-expiration-row">
              <text class="pkg-expiration-label">{{ t('esim.expiration') }}</text>
              <text class="pkg-expiration-value">{{ formatExpirationDate(item.usage?.expired_at || item.usage?.expires_at) }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 充值套餐区域 -->
      <view class="topup-section" ref="topupSection">
        <view class="topup-title-wrapper">
          <text class="section-title">{{ t('esim.buyTopupPlan') }}</text>
          <view v-if="isOperatorDiscontinued" class="discontinued-badge-topup">
            <text class="discontinued-text-topup">{{ t('order.discontinuedCannotTopupShort') }}</text>
          </view>
        </view>
        <view v-if="topupPlanGroups.length > 0" class="topup-packages-section">
          <view 
            v-for="(group, groupIndex) in topupPlanGroups" 
            :key="groupIndex"
            class="topup-package-group"
          >
            <text class="topup-group-title">{{ group.days }} {{ t('common.day') }}</text>
            <view class="topup-package-list">
              <view 
                v-for="plan in group.plans" 
                :key="plan.id" 
                class="topup-package-card"
                :class="{ 'topup-package-card-selected': selectedTopupPlan && selectedTopupPlan.id === plan.id }"
                @click="handleTopupPlanSelect(plan)"
              >
                <text class="topup-package-data">{{ plan.data }}</text>
                <view class="topup-package-price-container">
                  <view v-if="plan.discount_rate > 0" class="topup-price-with-discount">
                    <text class="topup-current-price">{{ formatTopupPrice(plan.discounted_price || plan.price) }}</text>
                    <view class="topup-price-bottom-row">
                      <text class="topup-original-price">{{ formatTopupPriceWithoutUnit(plan.price) }}</text>
                      <view class="topup-discount-badge">
                        <text class="topup-discount-text">{{ formatTopupDiscount(plan.discount_rate) }}</text>
                      </view>
                    </view>
                  </view>
                  <text v-else class="topup-package-price">{{ formatTopupPrice(plan.price) }}</text>
                </view>
              </view>
              </view>
            </view>
              </view>
        <view v-else class="topup-empty-container">
          <text class="topup-empty-text">{{ t('packageDetail.noPackages') }}</text>
            </view>
          </view>
      </scroll-view>

      <!-- 底部购买按钮 -->
      <view v-if="selectedTopupPlan" class="topup-modal-footer-fixed">
        <view class="topup-footer-summary">
          <view class="topup-footer-price-container">
            <text class="topup-footer-label">{{ t('order.price') }}</text>
            <text class="topup-footer-price">{{ formatTopupPrice(getTopupFinalPrice(selectedTopupPlan)) }}</text>
          </view>
          <view v-if="selectedTopupPlan.discount_rate > 0" class="topup-footer-discount">
            <text class="topup-footer-original">{{ formatTopupPriceWithoutUnit(selectedTopupPlan.price) }}</text>
            <text class="topup-footer-discount-badge">{{ formatTopupDiscount(selectedTopupPlan.discount_rate) }}</text>
          </view>
        </view>
        <button class="topup-footer-btn" @click="handleTopupBuyNow">{{ t('buyNow.purchase') }}</button>
      </view>
      </view>

    <!-- 更多信息弹框 -->
    <MoreInfoModal
      :visible="showMoreInfoModal"
      :product-data="productData"
      @close="handleMoreInfoClose"
    />
    
    <!-- iOS安装详情弹框 -->
    <IOSInstallModal
      :visible="showIOSInstallModal"
      :esim-data="esimData"
      @close="handleIOSInstallClose"
    />

    <!-- 操作菜单下拉面板 -->
    <view v-if="showActionMenu" class="action-dropdown-overlay" @click.stop="handleActionMenuClose">
      <view class="action-dropdown" @click.stop>
        <view class="action-menu-options">
          <view class="action-option" @click="handleDeleteAction">
            <text class="action-text">{{ t('esimDetail.delete') }}</text>
            <text class="action-icon iconfont icon-shanchu"></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 删除确认弹框 -->
    <view v-if="showArchiveConfirm" class="confirm-overlay" @click="handleArchiveConfirmClose">
      <view class="confirm-modal" @click.stop>
        <view class="delete-icon-wrapper">
          <view class="delete-icon-circle">
            <text class="delete-icon iconfont icon-shanchu"></text>
          </view>
        </view>
        <text class="confirm-title">{{ t('esimDetail.confirmDelete') }}</text>
        <view class="confirm-description">
          <text class="confirm-desc-text">{{ t('esimDetail.deleteWarning1') }}</text>
          <text class="confirm-desc-text">{{ t('esimDetail.deleteWarning2') }}</text>
        </view>
        <view class="confirm-buttons">
          <view class="confirm-btn cancel-btn" @click="handleArchiveConfirmClose">
            <text class="confirm-btn-text">{{ t('common.cancel') }}</text>
          </view>
          <view class="confirm-btn confirm-delete-btn" @click="confirmArchive">
            <text class="confirm-btn-text">{{ t('esimDetail.deleteEsim') }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 恢复确认弹框 -->
    <view v-if="showRestoreConfirm" class="confirm-overlay" @click="handleRestoreConfirmClose">
      <view class="confirm-modal" @click.stop>
        <text class="confirm-title">{{ t('esimDetail.confirmRestore') }}</text>
        <view class="confirm-buttons">
          <view class="confirm-btn cancel-btn" @click="handleRestoreConfirmClose">
            <text class="confirm-btn-text">{{ t('common.cancel') }}</text>
          </view>
          <view class="confirm-btn confirm-restore-btn" @click="confirmRestore">
            <text class="confirm-btn-text">{{ t('esimDetail.restore') }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 成功提示组件 -->
    <SuccessNotification
      :visible="showSuccessNotification"
      :title="successNotificationData.title"
      :message="successNotificationData.message"
      @close="handleSuccessNotificationClose"
    />
    
    <!-- 覆盖范围详情弹框 -->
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
import { ref, onMounted, watch, computed, nextTick, onUnmounted } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import { requestAnimationFrame } from '@/utils/ios-compatibility.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import MoreInfoModal from './MoreInfoModal.vue'
import IOSInstallModal from './IOSInstallModal.vue'
import SuccessNotification from './SuccessNotification.vue'
import CoverageModal from './CoverageModal.vue'
import { archiveOrder, unarchiveOrder } from '@/api/order.js'

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  esimData: {
    type: Object,
    default: null
  },
  scrollToTopup: {
    type: Boolean,
    default: false
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  productData: {
    type: Object,
    default: () => ({})
  },
  highZIndex: {
    type: Boolean,
    default: false
  },
})

// Emits
const emit = defineEmits(['close', 'purchase', 'archive', 'restore'])

// 响应式数据
const topupPlans = ref([])
const topupSection = ref(null)
const modalContent = ref(null)
const scrollTop = ref(0)
const showMoreInfoModal = ref(false)
const showIOSInstallModal = ref(false)
const showActionMenu = ref(false)
const showArchiveConfirm = ref(false)
const selectedTopupPlan = ref(null)
const showRestoreConfirm = ref(false)
const showSuccessNotification = ref(false)
const successNotificationData = ref({
  title: '',
  message: ''
})
const isProcessing = ref(false)
const showCoverageModal = ref(false)

// 套餐历史记录相关
const showPackageHistory = ref(false)
const currentPackageIndex = ref(0)

// 滚动性能优化相关
let scrollTimeout = null
let isScrolling = false

// 格式化数据大小 传入的参数是MB
const formatDataSize = (bytes, keepDecimals = false) => {
  // console.log('bytes', bytes)
  if (bytes === null || bytes === undefined) {
    return '0 MB'
  }
  if (keepDecimals) {
    // 保留两位小数
    return `${bytes.toFixed(2)} MB`
  } else {
    // 不保留小数
    return `${Math.round(bytes)} MB`
  }
}

// 格式化过期时间
const formatExpirationDate = (dateString) => {
  if (!dateString) return ''
  
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return dateString
    
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hours}:${minutes}`
  } catch (error) {
    return dateString
  }
}

const getUsagePackage = (usage) => {
  if (!usage) return null
  return usage?.package?.package ?? usage?.package ?? null
}

const getUsagePackageType = (usage) => {
  return getUsagePackage(usage)?.type
}

const formatTotalAmountToDataText = (amountMb) => {
  const n = Number(amountMb)
  if (!Number.isFinite(n) || n <= 0) return '0 MB'
  if (n < 1024) return `${Math.round(n)} MB`
  const gb = n / 1024
  const fixed = Number.isInteger(gb) ? gb.toFixed(0) : gb.toFixed(2).replace(/\.?0+$/, '')
  return `${fixed} GB`
}

// 计算数据使用比例 - 使用缓存优化性能
const dataUsageRatio = computed(() => {
  if (totalRemaining.value === 'unlimited' || totalData.value === 'unlimited') {
    return 1 // 无限流量显示为满格
  }
  const totalDataValue = Number(totalData.value)
  const totalRemainingValue = Number(totalRemaining.value)
  if (totalDataValue === 0) return 0
  if (totalRemainingValue === 0) return 0
  return totalRemainingValue / totalDataValue
})

// 计算仪表盘颜色
const gaugeColor = computed(() => {
  const ratio = dataUsageRatio.value
  // 当剩余流量为0时显示灰色
  if (ratio === 0) return '#e0e0e0' // 灰色，与背景色一致
  if (ratio > 0.5) return '#28a745' // 绿色
  if (ratio > 0.2) return '#ffc107' // 黄色
  return '#dc3545' // 红色
})

// 计算仪表盘填充角度
const gaugeFillAngle = computed(() => {
  return dataUsageRatio.value * 360
})

// 计算当前显示的套餐数据
const currentPackageData = computed(() => {
  const simUsage = props.esimData?.simUsage
  if (!simUsage) return null
  
  if (Array.isArray(simUsage)) {
    if (simUsage.length === 0) return null
    if (simUsage.length === 1) return simUsage[0]
    const selectedItem = simUsage[currentPackageIndex.value] || simUsage[0]
    if (getUsagePackageType(selectedItem) === 'sim') {
      let maxExpiredAt = 0
      let hasActive = false
      
      // 遍历所有套餐计算最晚过期时间和是否有激活状态
      simUsage.forEach(item => {
        // 计算过期时间
        const expDate = item.expired_at || item.expires_at
        if (expDate) {
          const time = new Date(expDate).getTime()
          if (time > maxExpiredAt) maxExpiredAt = time
        }
        if (item.status === 'ACTIVE') {
          hasActive = true
        }
      })

      let displayStatus = selectedItem.status
      if (displayStatus === 'EXPIRED' && hasActive) {
        displayStatus = 'ACTIVE'
      }

      // 动态计算剩余有效期天数
      let displayDay = selectedItem.package?.day
      if (maxExpiredAt > 0) {
        const now = new Date().getTime()
        const diffTime = maxExpiredAt - now
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        displayDay = diffDays > 0 ? diffDays : 0
      }
      return {
        ...selectedItem,
        status: displayStatus,
        expired_at: maxExpiredAt > 0 ? new Date(maxExpiredAt).toISOString() : selectedItem.expired_at,
        package: {
          ...selectedItem.package,
          day: displayDay
        }
      }
    }
    return selectedItem
  } else {
    return simUsage
  }
})

const hasTopupInSimUsage = computed(() => {
  const simUsage = props.esimData?.simUsage
  return Array.isArray(simUsage) && simUsage.some(item => getUsagePackageType(item) === 'topup')
})

const showMoreButton = computed(() => {
  const simUsage = props.esimData?.simUsage
  return Array.isArray(simUsage) && simUsage.some(item => getUsagePackageType(item) === 'topup')
})

const packageHistoryItems = computed(() => {
  const simUsage = props.esimData?.simUsage
  if (!Array.isArray(simUsage) || simUsage.length <= 1) return []
  
  if (!hasTopupInSimUsage.value) return []

  return simUsage.map((usage, index) => ({
    usage,
    originalIndex: index
  }))
})

// 计算当前套餐的状态
const coverageDisplayText = computed(() => {
  if (props.productData?.operator?.countries && props.productData.operator.countries.length > 0) {
    const count = props.productData.operator.countries.length
    if (count > 1) {
      return t('globalEsim.countriesRegions', { count })
    }
    return props.productData.operator.countries[0]?.title || props.productData?.region || props.productData?.coverage || ''
  }
  return props.productData?.region || props.productData?.coverage || ''
})

const coverageCountries = computed(() => {
  if (props.productData?.operator?.countries) {
    return props.productData.operator.countries
  }
  return []
})

const shouldShowCoverageClickable = computed(() => {
  return coverageCountries.value.length > 1
})

const handleCoverageClick = () => {
  if (coverageCountries.value.length > 1) {
    showCoverageModal.value = true
  }
}

const currentStatus = computed(() => {
  return currentPackageData.value?.status || 'UNKNOWN'
})

// 计算当前套餐的状态国际化key
const currentStatusI18nKey = computed(() => {
  switch (currentStatus.value) {
    case 'NOT_ACTIVE': return 'esim.status.notActive'
    case 'ACTIVE': return 'esim.status.active'
    case 'FINISHED': return 'esim.status.finished'
    case 'EXPIRED': return 'esim.status.expired'
    default: return 'esim.status.unknown'
  }
})

// 计算当前套餐的状态样式类
const currentStatusClass = computed(() => {
  switch (currentStatus.value) {
    case 'NOT_ACTIVE': return 'status-not-active'
    case 'ACTIVE': return 'status-active'
    case 'FINISHED': return 'status-finished'
    case 'EXPIRED': return 'status-expired'
    default: return 'status-unknown'
  }
})

// 判断是否存在 topup 类型的数据
const hasTopup = computed(() => {
  const simUsage = props.esimData?.simUsage
  return Array.isArray(simUsage) && simUsage.some(item => item.package?.type === 'topup')
})

// 计算汇总后的剩余数据
const totalRemaining = computed(() => {
  const simUsage = props.esimData?.simUsage
  if (!simUsage) return 0
  
  if (Array.isArray(simUsage)) {
    let total = 0
    let hasUnlimited = false
    
    simUsage.forEach(item => {
      // 如果套餐已过期，不计入剩余流量
      if (item.status === 'EXPIRED') return
      if (item && item.remaining !== null && item.remaining !== undefined) {
        if (item.package && item.package.data && 
            (item.package.data.toLowerCase().includes('unlimited') || 
             item.package.data.toLowerCase().includes('无限'))) {
          hasUnlimited = true
        } else {
          total += item.remaining
        }
      }
    })
    
    return hasUnlimited ? 'unlimited' : total
  } else {
    if (!simUsage || simUsage.remaining === null || simUsage.remaining === undefined) {
      return 0
    }
    
    if (simUsage.package && simUsage.package.data && 
        (simUsage.package.data.toLowerCase().includes('unlimited') || 
         simUsage.package.data.toLowerCase().includes('无限'))) {
      return 'unlimited'
    }
    return simUsage.remaining || 0
  }
})

// 计算汇总后的总数据
const totalData = computed(() => {
  const simUsage = props.esimData?.simUsage
  if (!simUsage) return 0
  
  if (Array.isArray(simUsage)) {
    let total = 0
    let hasUnlimited = false
    
    simUsage.forEach(item => {
      if (item && item.package && item.package.amount !== null && item.package.amount !== undefined) {
        if (item.package.data && 
            (item.package.data.toLowerCase().includes('unlimited') || 
             item.package.data.toLowerCase().includes('无限'))) {
          hasUnlimited = true
        } else {
          total += item.package.amount
        }
      }
    })
    
    return hasUnlimited ? 'unlimited' : total
  } else {
    if (!simUsage || !simUsage.package || simUsage.package.amount === null || simUsage.package.amount === undefined) {
      return 0
    }
    
    if (simUsage.package && simUsage.package.data && 
        (simUsage.package.data.toLowerCase().includes('unlimited') || 
         simUsage.package.data.toLowerCase().includes('无限'))) {
      return 'unlimited'
    }
    return simUsage.package.amount || 0
  }
})

// 格式化显示的数据
const formattedRemaining = computed(() => {
  if (totalRemaining.value === 'unlimited') {
    return t('esim.unlimited')
  }
  const value = Number(totalRemaining.value)
  return formatDataSize(value, false) // 剩余数据不保留小数
})

const formattedTotal = computed(() => {
  if (totalData.value === 'unlimited') {
    return t('esim.unlimited')
  }
  const value = Number(totalData.value)
  return formatDataSize(value, false) // 总数据不保留小数
})

const planDetailsForDisplay = computed(() => {
  if (!hasTopupInSimUsage.value) return currentPackageData.value
  const simUsage = props.esimData?.simUsage
  if (!Array.isArray(simUsage) || simUsage.length === 0) return currentPackageData.value

  let maxExpiredAt = 0
  const statusSet = new Set()
  let hasUnlimited = false
  let totalAmount = 0
  simUsage.forEach(item => {
    const expDate = item.expired_at || item.expires_at
    if (expDate) {
      const time = new Date(expDate).getTime()
      if (time > maxExpiredAt) maxExpiredAt = time
    }
    if (item?.status) statusSet.add(item.status)

    const pkg = getUsagePackage(item)
    if (pkg?.is_unlimited === true) {
      hasUnlimited = true
    } else if (typeof pkg?.data === 'string') {
      const s = pkg.data.toLowerCase()
      if (s.includes('unlimited') || s.includes('无限')) hasUnlimited = true
    }
    if (pkg?.amount !== null && pkg?.amount !== undefined && !hasUnlimited) {
      const v = Number(pkg.amount)
      if (Number.isFinite(v)) totalAmount += v
    }
  })

  const now = new Date().getTime()
  const diffTime = maxExpiredAt - now
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  const displayDay = maxExpiredAt > 0 ? (diffDays > 0 ? diffDays : 0) : null
  let displayStatus = 'UNKNOWN'
  if (statusSet.has('ACTIVE')) displayStatus = 'ACTIVE'
  else if (statusSet.has('NOT_ACTIVE')) displayStatus = 'NOT_ACTIVE'
  else if (statusSet.has('FINISHED')) displayStatus = 'FINISHED'
  else if (statusSet.has('EXPIRED')) displayStatus = 'EXPIRED'

  const displayDataText = hasUnlimited ? t('esim.unlimited') : formatTotalAmountToDataText(totalAmount)

  return {
    expired_at: maxExpiredAt > 0 ? new Date(maxExpiredAt).toISOString() : null,
    status: displayStatus,
    package: {
      day: displayDay,
      data: displayDataText
    }
  }
})

const formattedUsed = computed(() => {
  if (totalRemaining.value === 'unlimited' || totalData.value === 'unlimited') {
    return t('esim.unlimited')
  }
  const totalDataValue = Number(totalData.value)
  const totalRemainingValue = Number(totalRemaining.value)
  const used = totalDataValue - totalRemainingValue
  return formatDataSize(Number(used), false)
  // 如果是整数，则不保留小数
  // return formatDataSize(Math.max(0, used), used % 1 === 0 ? false : true) // 已用数据保留两位小数
})

// 获取充值套餐数据
const fetchTopupPlans = () => {
  topupPlans.value = props.productData?.operator?.packages || []
  selectedTopupPlan.value = null
}

// 按天数分组充值套餐
const topupPlanGroups = computed(() => {
  if (!topupPlans.value || topupPlans.value.length === 0) {
    return []
  }
  
  const grouped = {}
  topupPlans.value.forEach(plan => {
    const days = plan.day || 0
    if (!grouped[days]) {
      grouped[days] = []
    }
    
    grouped[days].push({
      id: plan.id,
      data: plan.data || 'N/A',
      price: plan.price,
      discount_rate: parseFloat(plan.discount_rate || 0),
      discounted_price: plan.discounted_price,
      day: days,
      planData: plan
    })
  })
  
  return Object.keys(grouped)
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map(days => ({
      days: parseInt(days),
      plans: grouped[days]
    }))
})

// 选择充值套餐
const handleTopupPlanSelect = (plan) => {
  if (selectedTopupPlan.value && selectedTopupPlan.value.id === plan.id) {
    selectedTopupPlan.value = null
  } else {
    selectedTopupPlan.value = plan
  }
}

// 格式化价格
const formatTopupPrice = (price) => {
  if (!price) return '$0.00 USD'
  if (typeof price === 'object' && price.formatted) {
    return price.formatted
  }
  return `$${parseFloat(price).toFixed(2)} USD`
}

const formatTopupPriceWithoutUnit = (price) => {
  if (!price) return '$0.00'
  if (typeof price === 'object' && price.formatted) {
    // 如果 price 是对象且有 formatted，尝试提取数字部分
    const formatted = price.formatted
    const match = formatted.match(/\$?([\d.]+)/)
    if (match) {
      return `$${parseFloat(match[1]).toFixed(2)}`
    }
    return formatted.replace(/\s*USD\s*$/i, '')
  }
  return `$${parseFloat(price).toFixed(2)}`
}

const getTopupFinalPrice = (plan) => {
  if (!plan) return 0
  const discounted = plan.planData?.discounted_price || plan.discounted_price
  if (discounted !== undefined && discounted !== null && discounted !== '') return discounted
  const original = Number(plan.planData?.price ?? plan.price ?? 0)
  const rawRate = Number(plan.discount_rate || 0)
  const rate = rawRate > 1 ? rawRate / 100 : rawRate
  return rate > 0 ? original * (1 - rate) : original
}

const formatTopupDiscount = (discountRate) => {
  if (!discountRate || discountRate <= 0) return ''
  const locale = getLocale()
  
  if (locale === 'zh-CN' || locale === 'zh-TW') {
    const discount = (1 - discountRate) * 10
    return `${discount.toFixed(2).replace(/\.?0+$/, '')}折`
  } else {
    const percentage = discountRate * 100
    const formattedPercentage = percentage % 1 === 0 
      ? percentage.toFixed(0) 
      : (percentage.toFixed(2).replace(/\.?0+$/, ''))
    return `${formattedPercentage}% off`
  }
}

// 处理充值购买
const handleTopupBuyNow = () => {
  if (!selectedTopupPlan.value) {
    return
  }
  
  if (isOperatorDiscontinued.value) {
    uni.showToast({
      title: t('order.discontinuedCannotTopup'),
      icon: 'none',
      duration: 2000
    })
    return
  }
  
  const plan = selectedTopupPlan.value.planData
  let topupData = { ...plan }
  topupData.coverages = props.productData?.coverages
  topupData.region = props.productData?.region
  topupData.operator = props.productData?.operator
  topupData.validity = plan.day
  topupData.esimPackage = props.esimData
  // 根据折扣率设置正确的价格
  const discountRate = parseFloat(plan.discount_rate || 0)
  topupData.price = discountRate > 0 ? plan.discounted_price : plan.price
  emit('purchase', topupData)
}

// 事件处理
const handleClose = () => {
  emit('close')
}

const handleOverlayClick = (e) => {
  if (e.target === e.currentTarget) {
  handleClose()
  }
}

// 判断运营商套餐是否已下架
const isOperatorDiscontinued = computed(() => {
  const operator = props.productData?.operator
  if(!operator || !operator.is_active) return false
  return !operator.is_active
})

const handlePurchase = (plan) => {
  if (isOperatorDiscontinued.value) {
    uni.showToast({
      title: t('order.discontinuedCannotTopup'),
      icon: 'none',
      duration: 2000
    })
    return
  }
  // 触发购买事件，传递产品数据给父组件
  let totupData = { ...plan }
  totupData.coverages = props.productData?.coverages
  totupData.region = props.productData?.region
  totupData.operator = props.productData?.operator
  totupData.validity = plan.day
  totupData.esimPackage = props.esimData
  emit('purchase', totupData)
}

const handleShowMore = () => {
  showMoreInfoModal.value = true
}

const handleMoreInfoClose = () => {
  showMoreInfoModal.value = false
}

const handleShowIOSInstallModal = () => {
  showIOSInstallModal.value = true
}

const handleIOSInstallClose = () => {
  showIOSInstallModal.value = false
}

// 更多操作菜单
const handleMoreClick = () => {
  showActionMenu.value = true
}

const handleActionMenuClose = () => {
  showActionMenu.value = false
}

// 删除操作
const handleDeleteAction = () => {
  showActionMenu.value = false
  showArchiveConfirm.value = true
}

const handleArchiveConfirmClose = () => {
  showArchiveConfirm.value = false
}

const confirmArchive = async () => {
  if (isProcessing.value) return
  isProcessing.value = true
  showArchiveConfirm.value = false
  try {
    const orderId = props.esimData?.id
    if (!orderId) {
      uni.showToast({
        title: t('esimDetail.deleteFailed'),
        icon: 'none'
      })
      isProcessing.value = false
      return
    }
    const res = await archiveOrder(orderId)
    if (res && res.success === false) {
      uni.showToast({
        title: t('esimDetail.deleteFailed'),
        icon: 'none'
      })
      isProcessing.value = false
    } else {
      uni.showToast({
        title: t('esimDetail.deleteSuccess'),
        icon: 'success'
      })
      handleClose()
      emit('archive', props.esimData)
    }
  } catch (error) {
    uni.showToast({
      title: t('esimDetail.deleteFailed'),
      icon: 'none'
    })
  } finally {
    isProcessing.value = false
  }
}

// 恢复操作
const handleRestoreAction = () => {
  showActionMenu.value = false
  showRestoreConfirm.value = true
}

const handleRestoreConfirmClose = () => {
  showRestoreConfirm.value = false
}

const handleSuccessNotificationClose = () => {
  showSuccessNotification.value = false
  // 关闭详情页面
  handleClose()
}

// 套餐历史记录相关函数
const handleTogglePackageHistory = () => {
  showPackageHistory.value = !showPackageHistory.value
}

const handleSelectPackage = (index) => {
  currentPackageIndex.value = index
}

// 获取套餐状态样式类
const getPackageStatusClass = (status) => {
  switch (status) {
    case 'NOT_ACTIVE': return 'status-not-active'
    case 'ACTIVE': return 'status-active'
    case 'FINISHED': return 'status-finished'
    case 'EXPIRED': return 'status-expired'
    default: return 'status-unknown'
  }
}

// 获取套餐状态国际化key
const getPackageStatusI18nKey = (status) => {
  switch (status) {
    case 'NOT_ACTIVE': return 'esim.status.notActive'
    case 'ACTIVE': return 'esim.status.active'
    case 'FINISHED': return 'esim.status.finished'
    case 'EXPIRED': return 'esim.status.expired'
    default: return 'esim.status.unknown'
  }
}

const confirmRestore = async () => {
  if (isProcessing.value) return
  isProcessing.value = true
  showRestoreConfirm.value = false
  try {
    const orderId = props.esimData?.id
    if (!orderId) {
      uni.showToast({
        title: t('archivedEsim.restoreFailed'),
        icon: 'none'
      })
      return
    }
    const res = await unarchiveOrder(orderId)
    if (res && res.success === false) {
      uni.showToast({
        title: t('archivedEsim.restoreFailed'),
        icon: 'none'
      })
    } else {
      successNotificationData.value = {
        title: t('archivedEsim.restoreSuccess'),
        message: t('archivedEsim.restoreSuccessMessage')
      }
      showSuccessNotification.value = true
      setTimeout(() => {
        emit('restore', props.esimData)
      }, 1500)
    }
  } catch (error) {
    uni.showToast({
      title: t('error.requestFailed'),
      icon: 'none'
    })
  } finally {
    isProcessing.value = false
  }
}

// 滚动到充值套餐区域
const scrollToTopupSection = () => {
  if (props.scrollToTopup && topupSection.value && modalContent.value) {
    // 延迟执行，确保DOM完全渲染
    setTimeout(() => {
      // 使用uni-app的选择器查询获取topup-section的位置
      const query = uni.createSelectorQuery()
      query.select('.topup-section').boundingClientRect()
      query.select('.modal-content').boundingClientRect()
      query.exec((res) => {
        if (res && res[0] && res[1]) {
          const topupSectionRect = res[0]
          const modalContentRect = res[1]
          const relativeTop = topupSectionRect.top - modalContentRect.top
          
          console.log('relativeTop:', relativeTop)
          console.log('ScrollTop calculated:', relativeTop)
          
          // 使用uni-app的方式直接操作模态框滚动
          try {
            // 获取当前滚动位置
            const scrollQuery = uni.createSelectorQuery()
            scrollQuery.select('.modal-content').scrollOffset()
            scrollQuery.exec((scrollRes) => {
              if (scrollRes && scrollRes[0]) {
                const currentScrollTop = scrollRes[0].scrollTop || 0
                const targetScrollTop = currentScrollTop + relativeTop
                
                // 直接设置scrollTop值
                scrollTop.value = targetScrollTop
                console.log('scrollTop set to:', targetScrollTop)
                
                // 延迟重置scrollTop，避免影响后续滚动
                setTimeout(() => {
                  scrollTop.value = 0
                }, 100)
              }
            })
            
          } catch (error) {
            console.log('Scroll failed:', error)
            // 备用方案：直接设置scrollTop
            scrollTop.value = relativeTop
            setTimeout(() => {
              scrollTop.value = 0
            }, 100)
          }
        } else {
          console.log('Query failed or elements not found')
        }
      })
    }, 200) // 增加延迟确保DOM完全渲染
  } else {
    console.log('Conditions not met for scrolling')
  }
}

// 初始化套餐索引
const initializePackageIndex = () => {
  const simUsage = props.esimData?.simUsage
  if (Array.isArray(simUsage) && simUsage.length > 1) {
    const simIndex = simUsage.findIndex(item => item.package?.type === 'sim')
    if (simIndex !== -1) {
      currentPackageIndex.value = simIndex
    } else {
      const activePackage = simUsage.find(item => item.status === 'ACTIVE')
      if (activePackage) {
        currentPackageIndex.value = simUsage.indexOf(activePackage)
      } else {
        currentPackageIndex.value = 0
      }
    }
  }
}

// 监听visible变化
watch(() => props.visible, (newVal) => {
  if (newVal) {
    fetchTopupPlans()
    // 初始化套餐索引
    initializePackageIndex()
    // 确保在下一个tick后执行滚动
    nextTick(() => {
      if (props.scrollToTopup) {
        // 增加更长的延迟确保DOM完全渲染setTimeout
        scrollToTopupSection()
      }
    })
  }
})

// 监听esimData变化
watch(() => props.esimData, () => {
  initializePackageIndex()
}, { immediate: true })

// 滚动事件处理函数
const handleScroll = () => {
  if (!isScrolling) {
    isScrolling = true
    // 使用兼容性requestAnimationFrame优化滚动性能
    requestAnimationFrame(() => {
      isScrolling = false
    })
  }
  
  // 清除之前的定时器
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
  }
  
  // 设置新的定时器，滚动结束后执行清理
  scrollTimeout = setTimeout(() => {
    // 滚动结束后的清理工作
    if (scrollTimeout) {
      clearTimeout(scrollTimeout)
      scrollTimeout = null
    }
  }, 150)
}

// 清理函数
const cleanup = () => {
  if (scrollTimeout) {
    clearTimeout(scrollTimeout)
    scrollTimeout = null
  }
  isScrolling = false
}

onMounted(() => {
  fetchTopupPlans()
  // 初始化套餐索引
  initializePackageIndex()
})

onUnmounted(() => {
  cleanup()
})
</script>

<style lang="scss" scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 10000;
  display: flex;
  align-items: flex-end;
  /* 为iPhone状态栏预留空间 */
  // padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
  
  &.high-z-index {
    z-index: 10003;
  }
}

.modal-content-wrapper {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  height: 100%;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  background: white;
  position: relative;
}

.modal-content {
  background: white;
  width: 100%;
  flex: 1 1 auto;
  overflow-y: auto;
  scroll-behavior: smooth;
  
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

.modal-content.has-footer {
  padding-bottom: calc(150rpx + env(safe-area-inset-bottom, 0px));
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(0.5vh, 0.25rem) max(4vw, 1.5rem);
  background: white;
  color: #1a1a1a;
  /* 为iPhone状态栏预留额外空间 */
  margin-top: env(safe-area-inset-top, 0);
}

.header-left, .header-right {
  display: flex;
  align-items: center;
}

.back-icon, .more-icon {
  font-size: max(4vw, 1.5rem);
  font-weight: bold;
}

.header-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
}

.esim-info-section-container {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  display: flex;
  flex-direction: column;
  margin-bottom: max(1vh, 0.5rem);
  padding-bottom: max(1vh, 0.5rem);
}

.esim-info-section {
  color: white;
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: max(3vw, 1.5rem);
}

.info-left {
  flex: 1;
  min-width: 0;
}

.show-more-btn {
  border: 1px solid white;
  border-radius: max(1vh, 0.5rem);
  padding: max(1vh, 0.5rem) max(2vw, 1rem);
  margin: 0 max(2vw, 1rem);
  background: transparent;
  transition: all 0.3s ease;
  width: 5rem;
  text-align: center;
  align-self: center;
  &:active {
    background: rgba(255, 255, 255, 0.1);
  }
}

.show-more-text-top {
  font-size: max(2.5vw, 0.875rem);
  color: white;
  font-weight: 500;
}

.info-row {
  display: flex;
  align-items: center;
  gap: max(1vw, 0.5rem);
  margin-bottom: max(0.5vh, 0.25rem);
}

.info-label {
  font-size: max(1.5vw, 0.75rem);
  color: rgba(255, 255, 255, 0.8);
}

.copy-icon {
  font-size: max(2.5vw, 0.875rem);
}

.iccid-number {
  font-size: max(2vw, 0.875rem);
  font-weight: 600;
  margin-bottom: max(1vh, 0.5rem);
  display: block;
}

.coverage-area {
  font-size: max(2vw, 0.875rem);
  font-weight: 600;
  color: white;
  display: block;
  margin-bottom: max(1vh, 0.5rem);
}

.coverage-value {
  font-size: max(2vw, 0.875rem);
  font-weight: 600;
  color: white;
  border: 1px dashed #ffffff;
  padding: max(0.2rem, 4rpx) max(0.5rem, 10rpx);
  border-radius: max(0.3rem, 6rpx);
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-block;
  margin-bottom: max(1vh, 0.5rem);
}

.coverage-clickable {
  cursor: pointer;
}

.coverage-value:active {
  background-color: rgba(255, 255, 255, 0.1);
  transform: scale(0.98);
}

.esim-card-visual {
  display: flex;
  align-items: center;
  gap: 0;
  // background: white;
  border-radius: max(1vh, 0.5rem);
  overflow: hidden;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  max-width: max(25vw, 10rem);
}

.card-left-section {
  background: #0f1b3f;
  padding: max(1.5vh, 0.75rem);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  min-width: max(15vw, 6rem);
  min-height: max(12vh, 4.5rem);
}

.stars-pattern {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: radial-gradient(circle, white 1px, transparent 1px);
  background-size: max(1.5vw, 0.5rem) max(1.5vw, 0.5rem);
  opacity: 0.3;
}

.change-logo {
  display: flex;
  align-items: center;
  gap: max(0.5vw, 0.25rem);
  margin-bottom: max(1vh, 0.5rem);
  z-index: 1;
  position: relative;
}

.red-star {
  color: #ff0000;
  font-size: max(3vw, 1.25rem);
  font-weight: bold;
}

.white-lines {
  display: flex;
  flex-direction: column;
  gap: max(0.25vw, 0.125rem);
}

.line {
  width: max(2vw, 0.75rem);
  height: max(0.5vw, 0.125rem);
  background: white;
  border-radius: max(0.25vw, 0.0625rem);
}

.change-text {
  font-size: max(2.5vw, 0.875rem);
  font-weight: bold;
  color: white;
  z-index: 1;
  position: relative;
}

.card-right-section {
  // background: white;
  // padding: max(1vh, 0.5rem);
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
}

.chip-image {
  width: max(20vw, 2.25rem);
  height: max(12vw, 1.5rem);
  object-fit: contain;
}

.warning-section {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  background: #fff3cd;
}

.warning-item {
  display: flex;
  align-items: flex-start;
  gap: max(2vw, 1rem);
  margin-bottom: max(2vh, 1rem);
  
  &:last-child {
    margin-bottom: 0;
  }
}

.warning-icon {
  font-size: max(4vw, 1.5rem);
  color: #856404;
  flex-shrink: 0;
  margin-top: max(0.5vh, 0.25rem);
}

.warning-text {
  font-size: max(2.5vw, 0.875rem);
  color: #856404;
  line-height: 1.4;
  flex: 1;
}

.install-section {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  background: white;
}

.section-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
  color: #1a1a1a;
  display: block;
  margin-bottom: max(1vh, 0.5rem);
}
.install-options {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
}

.install-option {
  display: flex;
  align-items: center;
  gap: max(2vw, 1rem);
  padding: max(2vh, 1rem);
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
}

.download-icon {
  font-size: max(3.5vw, 1.5rem);
  color: #0f1b3f;
}

.device-text {
  flex: 1;
  font-size: max(3vw, 1rem);
  color: #1a1a1a;
}

.arrow-icon {
  font-size: max(3vw, 1rem);
  color: #999;
  font-weight: bold;
}

.usage-section {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  background: white;
  border-top: 1px solid #f0f0f0;
}

.usage-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-icon {
  font-size: max(3vw, 1rem);
  color: #999;
  margin-bottom: max(2vh, 1rem);
}

.data-usage-section {
  display: flex;
  align-items: center;
  gap: max(3vw, 1.5rem);
  margin-bottom: max(2vh, 1rem);
}

.data-gauge {
  flex-shrink: 0;
}

.gauge-circle {
  width: max(18vw, 9rem);
  height: max(18vw, 9rem);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.gauge-circle::before {
  content: '';
  position: absolute;
  width: max(14vw, 7rem);
  height: max(14vw, 7rem);
  border-radius: 50%;
  background: white;
}

.gauge-text {
  font-size: max(3vw, 1.25rem);
  font-weight: bold;
  color: #0f1b3f;
  z-index: 1;
  position: relative;
}

.gauge-label {
  font-size: max(2vw, 0.75rem);
  color: #1a1a1a;
  z-index: 1;
  position: relative;
  margin-top: max(0.5vh, 0.25rem);
}

.data-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
}

.data-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.data-label {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
}

.usage-data-value {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 600;
}

.low-data-notification {
  background: #fff3cd;
  border-radius: max(1vh, 0.5rem);
  padding: max(2vh, 1rem);
  margin-top: max(2vh, 1rem);
}

.notification-header {
  display: flex;
  align-items: center;
  gap: max(1vw, 0.5rem);
  margin-bottom: max(1vh, 0.5rem);
}

.bell-icon {
  font-size: max(2.5vw, 0.875rem);
}

.notification-title {
  font-size: max(2.5vw, 0.875rem);
  font-weight: 600;
  color: #856404;
}

.notification-text {
  font-size: max(2.5vw, 0.875rem);
  color: #856404;
  line-height: 1.4;
}

.my-plan-section {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  background: white;
  border-top: 1px solid #f0f0f0;
}

.plan-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.plan-title-section {
  display: flex;
  align-items: center;
  gap: max(2vw, 1rem);
}

.stack-icon {
  font-size: max(3vw, 1rem);
  color: #999;
  align-self: anchor-center;
  margin-bottom: max(1vh, 0.5rem);
}

.status-tag {
  background: #ffc107;
  border-radius: max(1vh, 0.5rem);
  padding: max(0.5vh, 0.25rem) max(2vw, 1rem);
  display: inline-block;
  margin-bottom: max(1vh, 0.5rem);
}

/* 状态颜色 */
.status-tag.status-not-active { background: #6c757d; }
.status-tag.status-active { background: #28a745; }
.status-tag.status-finished { background: #17a2b8; }
.status-tag.status-expired { background: #dc3545; }
.status-tag.status-unknown { background: #6c757d; }

.status-text {
  font-size: max(2vw, 0.75rem);
  color: white;
  font-weight: 400;
}

.plan-details {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
}

.plan-detail-row {
  display: flex;
  align-items: center;
  gap: max(1vw, 0.5rem);
}

.detail-icon {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
}

.detail-label {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  flex: 1;
}

.detail-value {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 600;
}

.topup-section {
  padding: 0 max(4vw, 1.5rem) 0.5rem;
  background: white;
}

.topup-title-wrapper {
  display: flex;
  align-items: center;
  gap: max(1.5vw, 0.75rem);
  margin-bottom: max(1vh, 0.5rem);
}

.discontinued-badge-topup {
  background: #6c757d;
  border: 1px solid #6c757d;
  border-radius: max(1vh, 0.5rem);
  padding: max(0.5vh, 0.25rem) max(1vw, 0.5rem);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: max(1vh, 0.5rem);
}

.discontinued-text-topup {
  font-size: max(2vw, 0.75rem);
  color: white;
  font-weight: 400;
}

.topup-packages-section {
  margin-top: max(2vh, 16rpx);
}

.topup-package-group {
  margin-bottom: max(3vh, 24rpx);
}

.topup-group-title {
  display: block;
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 600;
  margin-bottom: max(1.5vh, 12rpx);
}

.topup-package-list {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 8rpx);
}

.topup-package-card {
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

.topup-package-card-selected {
  border: 2rpx solid #764ba2;
  box-shadow: 0 4rpx 12rpx rgba(118, 75, 162, 0.3);
}

.topup-package-data {
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
}

.topup-package-price-container {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: max(0.5vh, 4rpx);
}

.topup-package-price {
  font-size: max(1rem, 26rpx);
  color: #1a1a1a;
  font-weight: 500;
}

.topup-price-with-discount {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: max(0.5vh, 4rpx);
}

.topup-price-bottom-row {
  display: flex;
  align-items: center;
  gap: max(1vw, 8rpx);
  justify-content: flex-end;
}

.topup-current-price {
  font-size: max(1rem, 26rpx);
  color: #d81e06;
  font-weight: 600;
}

.topup-original-price {
  font-size: max(0.75rem, 20rpx);
  color: #999;
  text-decoration: line-through;
  font-weight: 400;
}

.topup-discount-badge {
  background: #ffe5e5;
  border-radius: max(0.25rem, 6rpx);
  padding: 0 max(1vw, 8rpx);
}

.topup-discount-text {
  font-size: max(0.75rem, 20rpx);
  color: #d81e06;
  font-weight: 500;
}

.topup-empty-container {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 60rpx) 0;
}

.topup-empty-text {
  font-size: max(1rem, 26rpx);
  color: #999;
}

.topup-modal-footer-fixed {
  background: #f3f3f3;
  border-top: 1px solid #ddd;
  box-sizing: border-box;
  width: 100%;
  min-height: 88rpx;
  padding: 12rpx 24rpx calc(12rpx + env(safe-area-inset-bottom, 0px));
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: fixed;
  left: 0;
  bottom: 0;
  z-index: 10010;
  box-shadow: 0 -2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.topup-footer-summary {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2rpx;
}

.topup-footer-price-container {
  display: flex;
  align-items: baseline;
  gap: 10rpx;
}

.topup-footer-label {
  color: #666;
  font-size: 22rpx;
}

.topup-footer-price {
  font-size: max(1.1rem, 28rpx);
  font-weight: 600;
  color: #d81e06;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.topup-footer-discount {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.topup-footer-original {
  color: #888;
  font-size: 20rpx;
  text-decoration: line-through;
}

.topup-footer-discount-badge {
  color: #d81e06;
  background: #ffe5e5;
  border-radius: 6rpx;
  padding: 2rpx 8rpx;
  font-size: 20rpx;
}

.topup-footer-btn {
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
  line-height: 1.5;
  text-align: center;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
    opacity: 0.9;
  }
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: inherit;
    background: transparent;
    pointer-events: none;
  }
}

/* 返回按钮样式 */
.back-btn {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-radius: max(1vh, 0.5rem);
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  margin: max(1vh, 0.5rem) max(4vw, 1.5rem);
  text-align: center;
  transition: all 0.3s ease;
  color: white;
  &:active {
    transform: scale(0.98);
  }
}

.back-text {
  font-size: max(3vw, 1rem);
  font-weight: 600;
  color: white;
}

/* 操作菜单样式 */
.action-dropdown-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  z-index: 3000;
}

.action-dropdown {
  position: absolute;
  top: max(12vh, 6rem);
  right: max(4vw, 1.5rem);
  background: white;
  border-radius: max(1vh, 0.5rem);
  padding: max(1vh, 0.5rem);
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.15);
  min-width: max(20vw, 8rem);
  z-index: 3001;
}

.action-menu-options {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.action-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(1vh, 0.5rem) max(2vh, 1rem);
  border-radius: max(0.5vh, 0.25rem);
  transition: all 0.3s ease;
  
  &:active {
    background: #f5f5f5;
  }
}

.action-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
}

.action-icon {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

/* 确认弹框样式 */
.confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.confirm-modal {
  background: white;
  border-radius: max(1vh, 0.5rem);
  padding: max(4vh, 2rem);
  margin: max(4vw, 2rem);
  max-width: max(80vw, 24rem);
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.delete-icon-wrapper {
  margin-bottom: max(2vh, 1rem);
}

.delete-icon-circle {
  width: max(12vw, 4rem);
  height: max(12vw, 4rem);
  border-radius: 50%;
  background: #667eea;
  display: flex;
  align-items: center;
  justify-content: center;
}

.delete-icon {
  font-size: max(6vw, 2rem);
  color: white;
}

.confirm-title {
  font-size: max(2vw, 1rem);
  font-weight: 600;
  color: #1a1a1a;
  text-align: center;
  margin-bottom: max(2vh, 1rem);
  display: block;
  line-height: 1.4;
}

.confirm-description {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
  margin-bottom: max(3vh, 1.5rem);
  width: 100%;
}

.confirm-desc-text {
  font-size: max(2vw, 0.875rem);
  color: #1a1a1a;
  text-align: center;
  line-height: 1.5;
}

.confirm-buttons {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
  width: 100%;
}

.confirm-btn {
  flex: 1;
  padding: max(1vh, 0.5rem);
  border-radius: max(1vh, 0.5rem);
  text-align: center;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.cancel-btn {
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
}

.confirm-archive-btn, .confirm-restore-btn, .confirm-delete-btn {
  background: #667eea;
  border: 1px solid transparent;
}

.confirm-btn-text {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1a1a1a;
}

.confirm-archive-btn .confirm-btn-text,
.confirm-restore-btn .confirm-btn-text,
.confirm-delete-btn .confirm-btn-text {
  color: white;
}

/* 显示更多按钮样式 */
.show-more-packages-btn {
  border: 1px solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
  padding: max(1vh, 0.5rem) max(2vw, 1rem);
  margin-top: max(1vh, 0.5rem);
  background: transparent;
  transition: all 0.3s ease;
  text-align: center;
  &:active {
    background: #f5f5f5;
  }
}

.show-more-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 500;
}

/* 套餐历史记录下拉区域样式 */
.package-history-dropdown {
  // margin-top: max(1vh, 0.5rem);
  // border-top: 1px solid #f0f0f0;
  padding-top: max(1vh, 0.5rem);
  // background: #f8f9fa;
  border-radius: max(1vh, 0.5rem);
  // padding: max(1vh, 0.5rem);
}

.pkg-history-item {
  background: white;
  border-radius: max(1vh, 0.5rem);
  padding: max(2vh, 1rem) max(3vw, 1.5rem);
  margin-bottom: max(1vh, 0.5rem);
  transition: all 0.3s ease;
  border: 1px solid #e9ecef;
  // 设置阴影
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
  &:active {
    background: #f8f9fa;
    transform: scale(0.98);
  }
  
  &:last-child {
    margin-bottom: 0;
  }
}

.pkg-history-info {
  display: flex;
  flex-direction: column;
  gap: max(0.5vh, 0.25rem);
  margin-bottom: max(1vh, 0.5rem);
}

.pkg-history-detail {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
}

.pkg-history-status {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.pkg-status-tag {
  border-radius: max(0.5vh, 0.25rem);
  padding: max(0.5vh, 0.25rem) max(1.5vw, 0.75rem);
  display: inline-block;
}

/* 状态颜色 */
.pkg-status-tag.status-not-active { background: #6c757d; }
.pkg-status-tag.status-active { background: #28a745; }
.pkg-status-tag.status-finished { background: #17a2b8; }
.pkg-status-tag.status-expired { background: #dc3545; }
.pkg-status-tag.status-unknown { background: #6c757d; }

.pkg-status-text {
  font-size: max(2vw, 0.75rem);
  color: white;
  font-weight: 400;
}

.pkg-expiration {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: max(0.25vh, 0.125rem);
}

.pkg-expiration-label {
  font-size: max(2vw, 0.75rem);
  color: #666;
}

.pkg-expiration-value {
  font-size: max(2vw, 0.75rem);
  color: #1a1a1a;
  font-weight: 500;
}

.pkg-history-item {
  background: white;
  border-radius: max(1vh, 0.5rem);
  padding: max(2vh, 1rem) max(3vw, 1.5rem);
  margin-bottom: max(1vh, 0.5rem);
  transition: all 0.3s ease;
  border: 1px solid #e9ecef;
  
  &:active {
    background: #f8f9fa;
    transform: scale(0.98);
  }
  
  &:last-child {
    margin-bottom: 0;
  }
}

.pkg-history-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: max(1vh, 0.5rem);
}

.pkg-history-left {
  display: flex;
  flex-direction: column;
  gap: max(0.5vh, 0.25rem);
  flex: 1;
}

.pkg-history-right {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: max(2vw, 1rem);
}

.pkg-history-detail {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
}

.pkg-expiration-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: max(1vh, 0.5rem);
  border-top: 1px solid #f0f0f0;
}

.pkg-expiration-label {
  font-size: max(2vw, 0.75rem);
  color: #666;
}

.pkg-expiration-value {
  font-size: max(2vw, 0.75rem);
  color: #1a1a1a;
  font-weight: 500;
}

/* 响应式设计 */
@media screen and (max-width: 350px) {
  .modal-content {
    max-height: 100vh;
    padding-bottom: max(2vh, 1rem);
    /* 小屏幕设备上的iPhone状态栏处理 */
    padding-top: max(env(safe-area-inset-top, max(3vh, 1.5rem)), max(3vh, 1.5rem));
  }
  
  .modal-header {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
    /* 小屏幕设备上的iPhone状态栏处理 */
    margin-top: env(safe-area-inset-top, 0);
  }
  
  .esim-info-section {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
    gap: max(2vw, 1rem);
  }
  
  .show-more-btn {
    padding: max(0.75vh, 0.375rem) max(1.5vw, 0.75rem);
    margin: 0 max(1.5vw, 0.75rem);
  }
  
  .warning-section,
  .install-section,
  .usage-section,
  .my-plan-section,
  .topup-section {
    padding: 0 max(3vw, 1rem) 0.5rem;
  }
  
  .back-btn {
    margin: max(1.5vh, 0.75rem) max(3vw, 1rem) max(1.5vh, 0.75rem) max(3vw, 1rem);
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
}

@media screen and (max-height: 700px) {
  .modal-content {
    max-height: 100vh;
    padding-bottom: max(2vh, 1rem);
    /* 低高度屏幕上的iPhone状态栏处理 */
    padding-top: max(env(safe-area-inset-top, max(3vh, 1.5rem)), max(3vh, 1.5rem));
  }
  
  .warning-item {
    margin-bottom: max(1.5vh, 0.75rem);
  }
  
  .topup-plans {
    gap: max(1.5vh, 0.75rem);
  }
  
  .data-usage-section {
    gap: max(2vw, 1rem);
  }
  
  .gauge-circle {
    width: max(15vw, 15rem);
    height: max(15vw, 15rem);
  }
  
  .gauge-circle::before {
    width: max(12vw, 12rem);
    height: max(12vw, 12rem);
  }
  
  .back-btn {
    margin: max(1.5vh, 0.75rem) max(4vw, 1.5rem) max(1.5vh, 0.75rem) max(4vw, 1.5rem);
    padding: max(1.5vh, 0.75rem) max(4vw, 1.5rem);
  }
}

/* iOS设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 2) {
  .modal-content {
    -webkit-overflow-scrolling: touch;
  }
}
</style> 
