<template>
  <view class="myesim-container">
    <!-- 顶部区域 -->
    <TopHeader />

    <!-- 主要内容区域 -->
    <view class="main-content">
      <!-- 说明文字 -->
      <view class="description-section">
        <text class="description-text">{{ t('myesim.description') }}</text>
      </view>

      <!-- 当前eSIM组件 -->
      <CurrentESIM 
        :orders-data="currentOrders"
        :loading="loading"
        :operator-map="operatorMap"
        @archive="handleArchive"
        @show-detail="handleShowDetail"
        @purchase="handlePurchase"
      />
    </view>

    <!-- 详细信息弹框 -->
    <ESIMDetailModal
      :visible="showDetailModal"
      :esim-data="selectedEsimData"
      :product-data="selectedOperatorData"
      :scroll-to-topup="scrollToTopup"
      :is-archived="false"
      @close="handleDetailModalClose"
      @purchase="handlePurchase"
      @archive="handleArchiveFromModal"
    />
    
    <!-- 安全结账弹框 -->
    <SecureCheckoutModal
      v-if="showSecureCheckout"
      :visible="showSecureCheckout"
      :product-data="purchaseProductData"
      @close="handleSecureCheckoutClose"
      @order-completed="handleOrderCompleted"
    />

    <!-- 浮动聊天按钮 -->
    <!-- <view class="fab">
      <text class="fab-icon">💬</text>
    </view> -->

    <!-- 公共底部导航栏 - 使用原生tabBar，注释掉自定义组件 -->
    <!-- <BottomNav 
      :current-page="'myesim'" 
      @navigate="handleNavigation"
    /> -->
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { onPullDownRefresh, onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t } from '@/utils/i18n.js'
import { getUserInfo, checkLoginStatus } from '@/api/auth.js'
import { getUserOrders } from '@/api/order.js'
import TopHeader from '@/components/TopHeader.vue'
import CurrentESIM from '@/components/CurrentESIM.vue'
import BottomNav from '@/components/BottomNav.vue'
import ESIMDetailModal from '@/components/ESIMDetailModal.vue'
import SecureCheckoutModal from '@/components/SecureCheckoutModal.vue'
import { trackPageView, trackPageHide } from '@/utils/analytics.js'

// 订单数据
const currentOrders = ref([])
const loading = ref(false)

// 模态框相关数据
const showDetailModal = ref(false)
const showSecureCheckout = ref(false)
const selectedEsimData = ref(null)
const scrollToTopup = ref(false)
const purchaseProductData = ref({})
const operatorMap = ref({})

// 计算属性：选中的运营商数据
const selectedOperatorData = computed(() => {
  const iccid = selectedEsimData.value?.sims?.[0]?.iccid
  if (!iccid) return null
  return operatorMap.value[iccid] || null
})

onMounted(() => {
  fetchUserOrders()
  
  // 监听登录状态变化
  uni.$on('loginStatusChanged', () => {
    console.log('myesim页面收到登录状态变化事件')
    // 延迟一点时间确保状态已经更新
    setTimeout(() => {
      // 检查登录状态，如果未登录则清空数据
      if (!checkLoginStatus()) {
        console.log('用户已退出登录，清空订单数据')
        currentOrders.value = []
        operatorMap.value = {}
        loading.value = false
      } else {
        console.log('用户已登录，重新获取订单数据')
        fetchUserOrders()
      }
    }, 300)
  })
  
  // 监听应用恢复事件
  uni.$on('appResumed', () => {
    console.log('myesim页面收到应用恢复事件')
    // 应用从后台恢复时，重新获取数据
    setTimeout(() => {
      console.log('应用恢复，重新获取订单数据...')
      fetchUserOrders()
    }, 300)
  })
  
  // 监听语言切换事件
  uni.$on('localeChanged', (locale) => {
    console.log('myesim页面收到语言切换事件:', locale)
    // 语言切换后重新加载数据
    setTimeout(() => {
      // 检查登录状态，只有登录用户才重新获取数据
      if (checkLoginStatus()) {
        console.log('语言切换，重新获取订单数据')
        fetchUserOrders()
      } else {
        console.log('用户未登录，无需重新获取数据')
      }
    }, 300)
  })
})

onUnmounted(() => {
  // 清理事件监听器
  uni.$off('loginStatusChanged')
  uni.$off('appResumed')
  uni.$off('localeChanged')
})

// 获取用户订单数据
const fetchUserOrders = async () => {
  try {
    loading.value = true
    // 获取用户信息
    const userInfo = getUserInfo()
    if (!userInfo || !userInfo.id) {
      console.error('用户信息不存在')
      uni.showToast({
        title: t('common.userNotLogin'),
        icon: 'none'
      })
      return
    }

    // 获取当前订单（未归档）
    const currentOrdersResponse = await getUserOrders(userInfo.id, {
      isArchived: 0,
      page: 1,
      limit: 999
    })
    // 处理响应数据
    if (currentOrdersResponse && currentOrdersResponse.success) {
      currentOrders.value = currentOrdersResponse.data.orders || []
      // 为当前订单加载运营商数据
      await loadOperatorData(currentOrders.value)
    } else {
      console.error('获取当前订单失败:', currentOrdersResponse?.message)
      currentOrders.value = []
    }
  } catch (error) {
    console.error('获取用户订单失败:', error)
    uni.showToast({
      title: t('common.networkError'),
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 加载运营商数据
const loadOperatorData = async (orders) => {
  if (!orders || orders.length === 0) return
  
  const { getOperatorESIM } = await import('@/api/package.js')
  
  for (const order of orders) {
    const iccid = order?.sims?.[0]?.iccid
    if (!iccid) continue
    
    try {
      const res = await getOperatorESIM(order.package_id)
      if (res.success) {
        const data = res.data
        let region = ''
        if (data.countries && data.countries.length > 1) {
          region = t('regionPackage.countriesRegions', { count: data.countries.length })
        } else if (data.countries && data.countries.length == 1) {
          region = data.countries[0].title
        }
        
        operatorMap.value[iccid] = {
          ...data,
          coverages: data.coverages,
          data: data.data,
          text: data.text,
          voice: data.voice,
          operator: data,
          region
        }
      }
    } catch (error) {
      console.error('获取运营商数据失败:', error)
    }
  }
}

// 处理页面加载时的URL参数
const onLoad = (options) => {
  // 页面加载时获取订单数据
  fetchUserOrders()
}

// 页面显示时刷新数据
onPageShow(() => {
  trackPageView()
  fetchUserOrders()
})

// 页面隐藏时追踪
onPageHide(() => {
  trackPageHide()
})

const handleNavigation = (page) => {
  switch (page) {
    case 'shop':
      uni.switchTab({ url: '/pages/index/index' })
      break
    case 'profile':
      uni.switchTab({ url: '/pages/profile/profile' })
      break
  }
}

const handleArchive = (esim) => {
  // 删除操作完成后刷新数据
  fetchUserOrders()
}

// 处理显示详细信息
const handleShowDetail = (esim, isRecharge = false) => {
  selectedEsimData.value = esim
  scrollToTopup.value = isRecharge
  showDetailModal.value = true
}

// 处理关闭详细信息弹框
const handleDetailModalClose = () => {
  showDetailModal.value = false
  selectedEsimData.value = null
  scrollToTopup.value = false
}

// 处理购买操作
const handlePurchase = (product) => {
  purchaseProductData.value = product
  showSecureCheckout.value = true
}

// 处理安全结账弹框关闭
const handleSecureCheckoutClose = () => {
  showSecureCheckout.value = false
  purchaseProductData.value = {}
  // 保持 ESIMDetailModal 打开，不关闭详情页
}

// 处理订单完成
const handleOrderCompleted = () => {
  // console.log('订单完成:', data)
  // uni.showToast({
  //   title: t('esim.purchaseSuccess'),
  //   icon: 'success'
  // })
  // showSecureCheckout.value = false
  fetchUserOrders()
}

// 处理归档操作（从ESIMDetailModal触发）
const handleArchiveFromModal = (esim) => {
  showDetailModal.value = false
  handleArchive(esim)
}

// 下拉刷新处理
onPullDownRefresh(async () => {
  console.log('myesim页面用户触发了下拉刷新')
  
  try {
    // 刷新订单数据
    await fetchUserOrders()
    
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
    console.error('myesim页面刷新失败:', error)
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

// 暴露方法给uni-app（onLoad 需要保留，因为可能在其他地方使用）
defineExpose({
  onLoad
})
</script>

<style lang="scss" scoped>
.myesim-container {
  min-height: 100dvh;
  box-sizing: border-box;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 移除原有的header样式，因为现在使用TopHeader组件 */

/* 移除logo相关样式，因为现在使用TopHeader组件 */

.main-content {
  flex: 1 1 auto;
  min-height: 0;
  box-sizing: border-box;
  padding: max(2vh, 16rpx) max(4vw, 24rpx) calc(var(--joyesim-tabbar-height) + env(safe-area-inset-bottom, 0px) + max(3vh, 24rpx));
  height: calc(100dvh - max(8vh, 60rpx));
  overflow-y: auto;
  overscroll-behavior: contain;
}

.description-section {
  margin-bottom: max(2vh, 1rem);
}

.description-text {
  font-size: max(1rem, 24rpx);
  color: #666;
  line-height: 1.5;
  font-weight: bold;
}



.fab {
  position: fixed;
  right: max(4vw, 24rpx);
  bottom: calc(var(--joyesim-tabbar-height) + env(safe-area-inset-bottom, 0px) + 24rpx);
  width: min(12vw, 64rpx);
  height: min(12vw, 64rpx);
  background: #ff4757;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(255, 71, 87, 0.3);
  z-index: 100;
}

.fab-icon {
  font-size: 32rpx;
  color: white;
}

@media screen and (max-width: 350px) {
  .main-content {
    padding: 12rpx 16rpx calc(var(--joyesim-tabbar-height) + env(safe-area-inset-bottom, 0px) + 20rpx);
    height: calc(100dvh - 50rpx);
  }
  
}

@media screen and (max-height: 700px) {
  .main-content {
    padding: 12rpx 20rpx calc(var(--joyesim-tabbar-height) + env(safe-area-inset-bottom, 0px) + 20rpx);
    height: calc(100dvh - 50rpx);
  }
}
</style> 