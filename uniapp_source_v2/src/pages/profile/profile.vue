<template>
  <view class="profile-container">
    <!-- 顶部区域 -->
    <TopHeader />

    <!-- 页面标题 -->
    <view class="page-title" :class="{ 'has-detail': currentDetail || selectedOrder }" @click="handleTitleClick">
      <view v-if="!currentDetail && !selectedOrder" class="title-text">{{t('profile.title') }}</view>
      <view v-else class="breadcrumb-title" @click.stop>
        <text class="breadcrumb-item clickable" @click.stop="goToProfile">{{ t('profile.title') }}</text>
        <text class="breadcrumb-arrow">/</text>
        <text v-if="currentDetail === 'orders' && !selectedOrder" class="breadcrumb-item active">{{ t('profile.orders') }}</text>
        <text v-else-if="currentDetail === 'orders' && selectedOrder" class="breadcrumb-item clickable" @click.stop="goBackToOrders">{{ t('profile.orders') }}</text>
        <text v-else-if="currentDetail !== 'orders'" class="breadcrumb-item active">{{ getBreadcrumbTitle() }}</text>
        <text v-if="selectedOrder" class="breadcrumb-arrow">/</text>
        <text v-if="selectedOrder" class="breadcrumb-item active">{{ t('profile.orderDetail') }}</text>
      </view>
    </view>

    <!-- 主要内容区域 -->
    <view class="main-content">
      <!-- 默认内容：菜单列表 -->
      <view v-if="!currentDetail" class="default-content">
        <!-- 未登录时显示登录提示区域 -->
        <view v-if="!isLoggedIn" class="login-prompt">
          <view 
            class="login-prompt-card" 
            @click="goToLogin"
            role="button"
            :aria-label="t('profile.loginPromptText') || '登录 / 注册'"
            tabindex="0"
            @keydown.enter="goToLogin"
            @keydown.space="goToLogin"
          >
            <text class="login-prompt-text">{{ t('profile.loginPromptText') || '登录 / 注册' }}</text>
            <view class="login-prompt-icon" aria-hidden="true">
              <span class="iconfont icon-user"></span>
            </view>
          </view>
          <view class="login-prompt-info">
            <text class="login-prompt-info-text">{{ t('profile.loginPromptInfo') || '您可以设置语言、查看隐私政策等基础功能' }}</text>
          </view>
        </view>

        <!-- 菜单项列表 -->
        <view class="menu-card">
          <template v-for="(item, idx) in filteredMenuItems" :key="item.name">
            <view class="menu-item" @click="handleMenuItemClick(item)">
              <text class="menu-text">{{ item.name }}</text>
              <view v-if="!item.noArrow" class="menu-arrow">
                <span class="iconfont icon-arrowright"></span>
              </view>
            </view>
            <!-- 分割线，最后一项不显示 -->
            <view
              v-if="idx !== filteredMenuItems.length - 1"
              class="menu-divider"
              :key="item.name + '-divider'"
            ></view>
          </template>
        </view>

        <!-- 退出按钮 - 仅登录时显示 -->
        <view v-if="isLoggedIn" class="logout-button" @click="handleLogout">
          <text class="logout-text">{{ t('profile.logout') }}</text>
          <view class="logout-arrow">
            <span class="iconfont icon-exit"></span>
          </view>
        </view>
      </view>

      <!-- 动态详情内容 -->
      <view v-else class="detail-content">
          <!-- 账户信息详情 -->
          <view v-if="currentDetail === 'account'" class="account-detail">
            <view class="form-content">
              <!-- 名字字段 -->
              <view class="form-group">
                <text class="form-label">{{ t('profile.firstName') }}</text>
                <input 
                  class="form-input input-text" 
                  v-model="accountData.firstName" 
                  :placeholder="t('profile.firstNamePlaceholder')"
                />
              </view>

              <!-- 姓氏字段 -->
              <!-- <view class="form-group">
                <text class="form-label">{{ t('profile.lastName') }}</text>
                <input 
                  class="form-input input-text" 
                  v-model="accountData.lastName" 
                  :placeholder="t('profile.lastNamePlaceholder')"
                />
              </view> -->

              <!-- 邮箱字段 -->
              <view class="form-group">
                <text class="form-label">{{ t('profile.email') }}</text>
                <view class="email-field">
                  <input 
                    class="form-input email-input" 
                    v-model="accountData.email" 
                    :disabled="!isEditingEmail"
                    :placeholder="t('profile.emailPlaceholder')"
                  />
                  <view class="field-icon">
                    <span class="iconfont icon-lock"></span>
                  </view>
                </view>
                <view class="edit-button" @click="handleEmailEdit">
                  <text class="edit-text">{{ isEditingEmail ? t('common.cancel') : t('common.edit') }}</text>
                </view>
              </view>

              <!-- 密码字段 -->
              <view class="form-group">
                <text class="form-label">{{ t('profile.currentPassword') }}</text>
                <view class="password-field">
                  <input 
                    class="form-input password-input" 
                    :type="showPassword ? 'text' : 'password'" 
                    v-model="accountData.password" 
                    :disabled="!isEditingPassword"
                    :placeholder="t('profile.passwordPlaceholder')"
                  />
                  <view class="field-icon">
                    <span class="iconfont icon-lock"></span>
                  </view>
                  <!-- <view class="password-toggle" @click="togglePassword">
                    <span class="iconfont" :class="showPassword ? 'icon-view' : 'icon-hide'"></span>
                  </view> -->
                </view>
                <view class="edit-button" @click="handlePasswordEdit">
                  <text class="edit-text">{{ isEditingPassword ? t('common.cancel') : t('common.edit') }}</text>
                </view>
              </view>

              <!-- 促销邮件开关 -->
              <!-- <view class="toggle-group">
                <view class="toggle-switch" @click="togglePromotionalEmail">
                  <view class="toggle-track" :class="{ active: accountData.promotionalEmail }">
                    <view class="toggle-thumb" :class="{ active: accountData.promotionalEmail }"></view>
                  </view>
                </view>
                <text class="toggle-text">我愿意接收促销电子邮件。</text>
              </view> -->
            </view>

            <!-- 保存按钮 -->
            <view class="save-button-container">
              <button class="save-button" @click="handleSave">{{ t('profile.saveChanges') }}</button>
            </view>

            <!-- 注销按钮 -->
            <view class="delete-account-button-container" v-if="accountData.register_type !== 'apple'">
              <button class="delete-account-button" @click="handleDeleteAccount">{{ t('profile.deleteAccount') }}</button>
            </view>
          </view>

          <!-- 已保存的银行卡详情 -->
          <view v-else-if="currentDetail === 'cards'" class="cards-detail">
            <SavedCards 
              ref="savedCardsRef"
              @add-card="handleAddCard"
              @edit-card="handleEditCard"
              @delete-card="handleDeleteCard"
            />
          </view>

          <!-- 订单详情 -->
          <view v-else-if="currentDetail === 'orders'" class="orders-detail">
            <OrdersList 
              v-if="!selectedOrder"
              :orders="orders"
              :loading="ordersLoading"
              @order-click="handleOrderClick"
            />
            <OrderDetail 
              v-else
              :order="selectedOrder"
              @view-receipt="handleViewReceipt"
              @delete-order="handleDeleteOrder"
              @go-to-pay="handleGoToPay"
            />
          </view>

          <!-- 关于我们详情 -->
          <view v-else-if="currentDetail === 'about'" class="about-detail">
            <AboutUs />
          </view>

          <!-- 帮助中心详情 -->
          <view v-else-if="currentDetail === 'help'" class="about-detail">
            <HelpCenter />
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
      :current-page="'profile'" 
      @navigate="handleNavigation"
    /> -->

    <!-- 密码修改弹窗 -->
    <ChangePasswordModal 
      :visible="showPasswordModal"
      ref="passwordModalRef"
      @close="onClosePasswordModal"
      @confirm="onChangePasswordConfirm"
    />
    
    <!-- 邮箱编辑弹窗 -->
    <ChangeEmailModal 
      :visible="showEmailModal"
      :current-email="accountData.email"
      :user-id="accountData.id"
      @close="showEmailModal = false"
      @email-changed="(email) => { accountData.email = email }"
    />
    
    <!-- 语言选择弹窗 -->
    <LanguageModal 
      :visible="showLanguageModal"
      :current-language="currentLanguage"
      @close="showLanguageModal = false"
      @select="handleLanguageSelect"
    />
    
    <!-- 隐私政策弹窗 -->
    <PrivacyPolicyModal 
      :visible="showPrivacyModal"
      @close="showPrivacyModal = false"
    />
    
    <!-- 安全结账弹框 -->
    <SecureCheckoutModal
      v-if="showSecureCheckout"
      :visible="showSecureCheckout"
      :product-data="purchaseProductData"
      @close="handleSecureCheckoutClose"
      @order-completed="handleOrderCompleted"
    />
    
    <!-- 注销账户弹框 -->
    <DeleteAccountModal
      :visible="showDeleteAccountModal"
      @close="showDeleteAccountModal = false"
      @success="handleDeleteAccountSuccess"
    />
    
    <!-- 银行卡编辑/新增弹框 -->
    <CardModal
      :visible="showCardModal"
      :is-edit="isEditCardMode"
      :card-data="currentCardData"
      @close="handleCardModalClose"
      @submit="handleCardModalSubmit"
    />
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { onPullDownRefresh, onPageShow, onPageHide } from '@dcloudio/uni-app'
import { t, getLocale } from '@/utils/i18n.js'
import { getUserInfo, checkLoginStatus } from '@/api/auth.js'
import TopHeader from '@/components/TopHeader.vue'
import ChangePasswordModal from './change-password-modal.vue'
import ChangeEmailModal from './change-email-modal.vue'
import LanguageModal from './language-modal.vue'
import PrivacyPolicyModal from './privacy-policy-modal.vue'
import DeleteAccountModal from './delete-account-modal.vue'
import SavedCards from './saved-cards.vue'
import OrdersList from './orders-list.vue'
import OrderDetail from './order-detail.vue'
import SecureCheckoutModal from '@/components/SecureCheckoutModal.vue'
import CardModal from '@/components/CardModal.vue'
import AboutUs from '@/components/AboutUs.vue'
import HelpCenter from '@/components/HelpCenter.vue'
import { logout, logoutServer, updateUserProfile } from '@/api/auth.js'
import { getUserOrdersByUserId, deleteOrder as deleteOrderApi } from '@/api/order.js'
import { trackPageView, trackPageHide } from '@/utils/analytics.js'
import { changePassword } from '@/api/auth.js'
import "@/static/fonts/iconfont.css"
import BottomNav from '@/components/BottomNav.vue'

// 登录状态
const isLoggedIn = ref(false)

const getOrderStatusCacheKey = (userId) => {
  return `user_order_status_${userId}`
}

const setCachedOrderStatus = (userId, hasOrders) => {
  if (!userId) return
  try {
    uni.setStorageSync(getOrderStatusCacheKey(userId), hasOrders)
  } catch (error) {
    console.error('设置订单状态缓存失败:', error)
  }
}

// 检查登录状态
const checkLogin = () => {
  try {
    console.log('开始检查登录状态...')
    const newLoginStatus = checkLoginStatus()
    console.log('登录状态检查结果:', newLoginStatus, '当前状态:', isLoggedIn.value)
    
    isLoggedIn.value = newLoginStatus
    
    // 如果登录状态发生变化，更新用户信息
    if (newLoginStatus) {
      updateUserInfo()
    } else {
      // 未登录时清空用户信息
      clearUserInfo()
    }
    
  } catch (error) {
    // 如果检查失败，默认设置为未登录状态
    isLoggedIn.value = false
    clearUserInfo()
  }
}

// 更新用户信息
const updateUserInfo = () => {
  try {
    const userInfo = getUserInfo()
    const profile = userInfo && (userInfo.data || userInfo)
    if (profile && typeof profile === 'object') {
      if (profile.username) {
        accountData.firstName = profile.username
        originalUsername.value = profile.username
      }
      if (profile.email) {
        accountData.email = profile.email
      }
      if (profile.id) {
        accountData.id = profile.id
      }
      if (profile.register_type) {
        accountData.register_type = profile.register_type
      }
    }
  } catch (error) {
    console.error('更新用户信息失败:', error)
  }
}

// 清空用户信息
const clearUserInfo = () => {
  accountData.firstName = ''
  accountData.email = ''
  accountData.id = ''
  originalUsername.value = ''
}

// 跳转到登录页面
const goToLogin = () => {
  uni.navigateTo({
    url: '/pages/login/login'
  })
}

// 跳转到注册页面
const goToRegister = () => {
  uni.navigateTo({
    url: '/pages/login/register'
  })
}

const passwordModalRef = ref(null)
const savedCardsRef = ref(null)
const currentDetail = ref(null)
const showPasswordModal = ref(false)
const showEmailModal = ref(false)
const showLanguageModal = ref(false)
const showPrivacyModal = ref(false)
const showDeleteAccountModal = ref(false)
const selectedOrder = ref(null) // 当前选中的订单
const showSecureCheckout = ref(false)
const purchaseProductData = ref({})
const currentLanguage = ref(getLocale()) // 当前语言

// 银行卡弹框相关状态
const showCardModal = ref(false)
const isEditCardMode = ref(false)
const currentCardData = ref({})

// 订单数据
const orders = ref([])
const ordersLoading = ref(false)

const formatPrice = (currency, price) => {
  const symbolMap = { 'USD': '$', 'EUR': '€', 'GBP': '£', 'CNY': '¥', 'JPY': '¥' }
  const symbol = symbolMap[currency] || ''
  return symbol ? `${symbol} ${price} ${currency}` : `${price}`
}

const mapOrder = (o) => {
  const createdAt = o?.created_at ? new Date(o.created_at) : null
  const dateStr = createdAt ? createdAt.toLocaleString() : ''
  const iconText = (o?.esim_type || 'ESIM').toString().toUpperCase().slice(0, 6)
  const statusActive = o?.status === 'completed'
  return {
    id: o?.id,
    image_url: o?.image_url,
    iconText,
    statusClass: statusActive ? 'status-active' : 'status-expired',
    duration: `${o?.validity || ''} ${t('common.day')} - ${t('profile.validity')}`,
    dataFormat: `${o?.data || ''} - ${t('profile.data')}`,
    date: dateStr,
    priceFormat: formatPrice(o?.currency, o?.price),
    status: statusActive ? 'active' : 'expired',
    // detail view fields
    orderId: o?.code || o?.airalo_code || String(o?.id || ''),
    orderDate: dateStr,
    packageName: o?.package_name || '',
    coverage: o?.esim_type || '',
    validity: `${o?.validity || ''} ${t('common.day')}`,
    totalPrice: formatPrice(o?.currency, o?.price),
    ...o
  }
}

const loadUserOrders = async () => {
  try {
    const userId = accountData.id
    if (!userId) return
    
    ordersLoading.value = true
    const result = await getUserOrdersByUserId(userId)
    const list = result?.data || []
    orders.value = Array.isArray(list) ? list.map(mapOrder) : []
  } catch (e) {
    orders.value = []
  } finally {
    ordersLoading.value = false
  }
}

// 银行卡相关数据已移至SavedCards组件内部管理

// 账户信息数据
const accountData = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '******',
  promotionalEmail: true,
  id: "",
  register_type: ""
})

const originalUsername = ref('')

// 页面显示时检查登录状态
onPageShow(() => {
  trackPageView()
  // 强制检查登录状态
  setTimeout(() => {
    checkLogin()
  }, 100)
})

// 页面隐藏时追踪
onPageHide(() => {
  trackPageHide()
})

// 页面激活时检查登录状态
const onActivate = () => {
  setTimeout(() => {
    checkLogin()
  }, 100)
}

// 添加页面激活事件监听
onMounted(() => {
  checkLogin()
  // 初始化时同步语言选择与全局语言
  currentLanguage.value = getLocale()
  // 监听语言切换事件
  uni.$on('localeChanged', (locale) => {
    currentLanguage.value = locale
  })
  
  // 监听登录状态变化，立即更新状态
  uni.$on('loginStatusChanged', () => {
    console.log('当前登录状态:', isLoggedIn.value)
    
    // 延迟一点时间确保token已经更新
    setTimeout(() => {
      checkLogin()
    }, 200)
  })
  
  // 监听应用恢复事件
  uni.$on('appResumed', () => {
    // 应用从后台恢复时，重新检查登录状态
    setTimeout(() => {
      checkLogin()
    }, 300)
  })
})

onUnmounted(() => {
  uni.$off('localeChanged')
  uni.$off('loginStatusChanged')
  uni.$off('appResumed')
})

// 编辑状态
const isEditingEmail = ref(false)
const isEditingPassword = ref(false)
const showPassword = ref(false)

const menuItems = computed(() => [
  { name: t('profile.accountInfo'), action: 'account' },
  // { name: t('profile.savedCards'), action: 'cards' },
  { name: t('profile.orders'), action: 'orders' },
  { name: `${t('profile.language')}：${getLanguageDisplayName(currentLanguage.value)}`, action: 'language' },
  { name: `${t('profile.currency')}：${t('language.currency')}`, action: 'currency', noArrow: true},
  { name: t('profile.privacyPolicy'), action: 'privacy'},
  { name: t('aboutUs.aboutUs'), action: 'about', noArrow: true},
  { name: t('profile.helpCenter'), action: 'help', noArrow: true}
])

const filteredMenuItems = computed(() => {
  return menuItems.value.filter(item => {
    // 未登录时隐藏账户信息、订单和保存的卡片相关菜单项
    if (!isLoggedIn.value) {
      return item.action !== 'orders' && item.action !== 'account' && item.action !== 'cards'
    }
    // 登录后显示所有菜单项
    return true
  })
})

const handleNavigation = (page) => {
  switch (page) {
    case 'shop':
      uni.switchTab({ url: '/pages/index/index' })
      break
    case 'myesim':
      uni.switchTab({ url: '/pages/myesim/myesim' })
      break
  }
}

// 获取语言显示名称
const getLanguageDisplayName = (languageCode) => {
  const languageMap = {
    'zh-CN': t('language.simplifiedChinese'),
    'zh-TW': t('language.traditionalChinese'),
    'en': t('language.english')
  }
  return languageMap[languageCode] || t('language.simplifiedChinese')
}

const handleMenuItemClick = (item) => {
  // 检查登录状态 - 账户相关功能、订单和保存的卡片需要登录
  if (!isLoggedIn.value && (item.action === 'account' || item.action === 'orders' || item.action === 'cards')) {
    uni.showToast({
      title: t('common.userNotLogin') || '请先登录',
      icon: 'none',
      duration: 2000
    })
    // 跳转到登录页面
    uni.navigateTo({
      url: '/pages/login/login'
    })
    return
  }

  switch (item.action) {
    case 'account':
      currentDetail.value = 'account'
      break
    case 'cards':
      currentDetail.value = 'cards'
      break
    case 'orders':
      currentDetail.value = 'orders'
      loadUserOrders()
      break
    case 'language':
      showLanguageModal.value = true
      break
    case 'currency':
      // 货币设置功能暂未实现，不显示提示
      break
    case 'about':
      currentDetail.value = 'about'
      break
    case 'help':
      currentDetail.value = 'help'
      break
    case 'privacy':
      showPrivacyModal.value = true
      break
  }
}

// 处理邮箱编辑
const handleEmailEdit = () => {
  if (accountData.register_type === 'apple') {
    uni.showToast({
      title: t('profile.appleEmailEditBlocked'),
      icon: 'none'
    })
    return
  }
  if (!isEditingEmail.value) {
    // 开始编辑邮箱时显示邮箱编辑弹框
    showEmailModal.value = true
  } else {
    // 取消编辑时恢复原值
    isEditingEmail.value = false
    accountData.email = '1932701733@qq.com'
  }
}

// 处理密码编辑
const handlePasswordEdit = () => {
  if (accountData.register_type === 'apple') {
    uni.showToast({
      title: t('profile.applePasswordEditBlocked'),
      icon: 'none'
    })
    return
  }
  if (!isEditingPassword.value) {
    // 开始编辑密码时显示密码修改弹窗
    showPasswordModal.value = true
  } else {
    // 取消编辑时恢复原值
    isEditingPassword.value = false
    accountData.password = '******'
  }
}

// 切换密码显示
const togglePassword = () => {
  showPassword.value = !showPassword.value
}

// 切换促销邮件
const togglePromotionalEmail = () => {
  accountData.promotionalEmail = !accountData.promotionalEmail
}

// 保存更改
const handleSave = async () => {
  const hasUsernameChanged = accountData.firstName !== originalUsername.value
  if (hasUsernameChanged) {
    const result = await updateUserProfile({ username: accountData.firstName, userId: accountData.id })
    if (result && result.success) {
      originalUsername.value = accountData.firstName
      uni.showToast({ title: t('profile.saveSuccess'), icon: 'success' })
    } else {
      uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
      return
    }
  } else {
    uni.showToast({ title: t('profile.saveSuccess'), icon: 'success' })
  }
  
  // 重置编辑状态
  isEditingEmail.value = false
  isEditingPassword.value = false
  showPassword.value = false
}

// 银行卡相关事件处理
const handleAddCard = () => {
  // 显示新增银行卡弹框
  isEditCardMode.value = false
  currentCardData.value = {}
  showCardModal.value = true
}

const handleEditCard = (card) => {
  // 显示编辑银行卡弹框
  isEditCardMode.value = true
  currentCardData.value = card
  showCardModal.value = true
}

const handleDeleteCard = (card) => {
  // 银行卡删除成功后的处理
  console.log('银行卡删除成功:', card)
}

// 银行卡弹框事件处理
const handleCardModalClose = () => {
  showCardModal.value = false
  isEditCardMode.value = false
  currentCardData.value = {}
}

const handleCardModalSubmit = (cardData) => {
  // 银行卡提交成功后的处理
  const wasEditMode = isEditCardMode.value
  
  showCardModal.value = false
  isEditCardMode.value = false
  currentCardData.value = {}
  
  // 通知SavedCards组件刷新数据
  if (savedCardsRef.value && savedCardsRef.value.loadBankCards) {
    savedCardsRef.value.loadBankCards()
  }
  
  uni.showToast({
    title: wasEditMode ? t('card.editSuccess') || '银行卡编辑成功' : t('card.addSuccess') || '银行卡添加成功',
    icon: 'success'
  })
}

// 处理订单点击
const handleOrderClick = (order) => {
  selectedOrder.value = order
}

// 处理查看收据
const handleViewReceipt = (order) => {
  uni.showToast({
    title: t('profile.viewReceipt'),
    icon: 'none'
  })
}

// 处理删除订单
const handleDeleteOrder = async (order) => {
  try {
    const res = await deleteOrderApi(order.id, order.type)
    if (res && res.success !== false) {
      // 成功后刷新订单列表并返回列表
      await loadUserOrders()
      selectedOrder.value = null
      uni.showToast({ title: t('profile.deleteSuccess'), icon: 'success' })
    } else {
      uni.showToast({ title: (res && res.message) || t('error.requestFailed'), icon: 'none' })
    }
  } catch (e) {
    uni.showToast({ title: t('error.networkError'), icon: 'none' })
  }
}

// 处理去支付
const handleGoToPay = (productData) => {
  purchaseProductData.value = productData
  showSecureCheckout.value = true
}

// 处理安全结账弹框关闭
const handleSecureCheckoutClose = () => {
  showSecureCheckout.value = false
  purchaseProductData.value = {}
}

// 处理订单完成
const handleOrderCompleted = (orderData) => {
  console.log('订单完成:', orderData)
  uni.showToast({
    title: t('esim.purchaseSuccess'),
    icon: 'success'
  })
  const userInfo = getUserInfo()
  if (userInfo && userInfo.id) {
    setCachedOrderStatus(userInfo.id, true)
  }
  uni.$emit('orderStatusChanged')
  // showSecureCheckout.value = false
  loadUserOrders()
  selectedOrder.value = {
    ...selectedOrder.value,
    ...orderData.orderData
  }
}


// 处理语言选择
const handleLanguageSelect = (language) => {
  currentLanguage.value = language.value
  uni.showToast({
    title: t('profile.languageSuccess'),
    icon: 'success'
  })
}

const handleLogout = () => {
  uni.showModal({
    title: t('profile.confirmLogout'),
    content: t('profile.logoutConfirm'),
    confirmText: t('common.confirm'),
    cancelText: t('common.cancel'),
    success: (res) => {
      if (res.confirm) {
        logoutServer().then((result) => {
          if(result.success){
            // 先调用logout()清除本地存储的token和用户信息
            logout()
            
            // 然后清空本地状态
            isLoggedIn.value = false
            clearUserInfo()
            
            // 发送登录状态变化事件
            uni.$emit('loginStatusChanged')
            
            // 显示退出成功提示
            uni.showToast({
              title: t('profile.logout') + ' ' + t('common.success'),
              icon: 'success',
              duration: 2000
            })
          } else {
            uni.showToast({
              title: t('profile.logout') + ' ' + t('common.failed'),
              icon: 'error',
              duration: 2000
            })
            console.error('退出登录失败:', error)
          }
        }).catch((error) => {
          // 提示退出登录失败
          uni.showToast({
            title: t('profile.logout') + ' ' + t('common.failed'),
            icon: 'error',
            duration: 2000
          })
          console.error('退出登录失败:', error)
        })
      }
    }
  })
}

// 返回主菜单
const goBack = () => {
  if (selectedOrder.value) {
    selectedOrder.value = null
  } else {
    currentDetail.value = null
  }
}

// 返回个人资料主页面
const goToProfile = () => {
  currentDetail.value = null
  selectedOrder.value = null
}

// 返回订单列表
const goBackToOrders = () => {
  selectedOrder.value = null
}

// 处理页面标题点击
const handleTitleClick = () => {
  if (selectedOrder.value) {
    selectedOrder.value = null
  } else if (currentDetail.value) {
    goBack()
  }
}

// 获取面包屑标题
const getBreadcrumbTitle = () => {
  if (selectedOrder.value) {
    return t('profile.orderDetail')
  }
  
  switch (currentDetail.value) {
    case 'account':
      return t('profile.accountInfo')
    case 'cards':
      return t('profile.savedCards')
    case 'orders':
      return t('profile.orders')
    case 'about':
      return t('aboutUs.aboutUs')
    case 'help':
      return t('profile.helpCenter')
    default:
      return t('profile.title')
  }
}

// 处理密码修改确认回调
const onChangePasswordConfirm = async ({ currentPassword, newPassword, confirmPassword }) => {
  try {
    const payload = {
      userId: accountData.id,
      currentPassword,
      newPassword,
      confirmPassword
    }
    const result = await changePassword(payload)
    if (result && result.success) {
      uni.showToast({ title: t('changePassword.success'), icon: 'success' })
      // 清空弹窗表单并关闭
      passwordModalRef?.value?.resetForm && passwordModalRef.value.resetForm()
      showPasswordModal.value = false
    } else {
      uni.showToast({ title: (result && result.message) || t('error.requestFailed'), icon: 'none' })
    }
  } catch (e) {
    uni.showToast({ title: t('error.networkError'), icon: 'none' })
  }
}

// 关闭密码弹窗时清空表单
const onClosePasswordModal = () => {
  passwordModalRef?.value?.resetForm && passwordModalRef.value.resetForm()
  showPasswordModal.value = false
}

// 处理注销账户
const handleDeleteAccount = () => {
  showDeleteAccountModal.value = true
}

// 处理注销账户成功
const handleDeleteAccountSuccess = () => {
  showDeleteAccountModal.value = false
  
  // 清空本地状态
  isLoggedIn.value = false
  clearUserInfo()
  
  // 发送登录状态变化事件
  uni.$emit('loginStatusChanged')
  
  // 返回主菜单
  currentDetail.value = null
  selectedOrder.value = null
}

// 下拉刷新处理 - UniApp原生生命周期
onPullDownRefresh(async () => {
  console.log('用户触发了下拉刷新')
  
  try {
    // 根据当前页面状态执行不同的刷新逻辑
    if (currentDetail.value === 'orders') {
      if (selectedOrder.value) {
        // 在订单详情页面，刷新订单列表并更新当前选中的订单
        await loadUserOrders()
        // 从刷新后的订单列表中找到对应的订单并更新selectedOrder
        const updatedOrder = orders.value.find(order => order.id === selectedOrder.value.id)
        if (updatedOrder) {
          selectedOrder.value = updatedOrder
        }
      } else {
        // 在订单列表页面，刷新订单列表
        await loadUserOrders()
      }
    } else if (currentDetail.value === 'account') {
      // 刷新账户信息 - 重新获取用户信息
      const userInfo = await getUserInfo()
      if (userInfo) {
        accountData.value = userInfo
      }
    } else if (currentDetail.value === 'cards') {
      // 刷新银行卡列表 - 如果有SavedCards组件的话
      // 这里可以触发SavedCards组件的刷新
    } else {
      // 默认刷新用户信息
      const userInfo = await getUserInfo()
      if (userInfo) {
        accountData.value = userInfo
      }
    }
    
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
    console.error('刷新失败:', error)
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

</script>

<style lang="scss" scoped>
.profile-container {
  min-height: 100dvh;
  box-sizing: border-box;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.page-title {
  background: white;
  padding: max(1vh, 1rem) max(4vw, 1.5rem);
  text-align: center;
  border-bottom: 0.0625rem solid #f0f0f0;
  position: relative;
}

.title-text {
  font-size: 1.2rem;
  font-weight: 600;
  color: #1a1a1a;
}

// 返回按钮样式
.page-title::before {
  content: '';
  position: absolute;
  left: max(4vw, 1.5rem);
  top: 50%;
  transform: translateY(-50%);
  font-size: 1.0rem;
  color: #1a1a1a;
  font-weight: 600;
  cursor: pointer;
  z-index: 10;
  opacity: 0;
  transition: opacity 0.3s ease;
  font-family: 'iconfont';
}

.page-title.has-detail::before {
  opacity: 1;
  content: '\e657'; /* arrow-left 的 unicode */
}

.breadcrumb-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.breadcrumb-title .breadcrumb-item {
  font-size: 1.2rem;
  color: #1a1a1a;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &.clickable {
    color: #666;
    
    &:hover {
      color: #1a1a1a;
    }
  }
  
  &.active {
    color: #1a1a1a;
    font-weight: 600;
  }
}

.breadcrumb-title .breadcrumb-arrow {
  font-size: 1.2rem;
  color: #999;
  margin: 0;
}

.main-content {
  flex: 1 1 auto;
  min-height: 0;
  box-sizing: border-box;
  padding: max(1vh, 0.5rem) max(2vw, 1rem) calc(var(--joyesim-tabbar-height) + env(safe-area-inset-bottom, 0px) + max(2vh, 1rem));
  gap: max(1vh, 0.5rem);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  height: calc(100dvh - max(12vh, 6rem));
}

.login-required {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  background: #f5f5f5;
}

.login-card {
  background: white;
  border-radius: 1rem;
  padding: max(3vh, 2rem);
  text-align: center;
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: max(1vh, 0.5rem);
}

.login-icon {
  font-size: 3rem;
  color: #667eea;
}

.login-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #1a1a1a;
}

.login-desc {
  font-size: 0.875rem;
  color: #666;
  margin-top: max(1vh, 0.5rem);
  margin-bottom: max(2vh, 1rem);
}

.login-buttons {
  display: flex;
  gap: max(1vh, 0.5rem);
}

.login-btn {
  flex: 1;
  padding: max(0.8vh, 0.4rem) max(4vw, 1.5rem);
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;

  &.primary {
    background: linear-gradient(to right, #667eea8a, #764ba2);
    color: white;
    border: none;

    &:active {
      transform: scale(0.98);
    }
  }

  &.secondary {
    background: #f8f9fa;
    color: #666;
    border: 0.0625rem solid #ddd;

    &:active {
      transform: scale(0.98);
    }
  }
}

.btn-text {
  color: white;
}

.default-content {
  gap: max(1vh, 0.5rem);
  flex: 1;
}

.detail-content {
  gap: max(1vh, 0.5rem);
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  // height: calc(100% - max(1vh, 0.5rem));
}

.menu-card {
  background: #fff;
  border-radius: 1rem;
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.menu-item {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: max(2vh, 1rem) max(3vw, 1.25rem);
  background: transparent;
  transition: all 0.3s ease;
  cursor: pointer;
  
  &:active {
    transform: scale(0.98);
    background: #f8f9fa;
  }
}

.menu-divider {
  width: 100%;
  height: 0.0625rem;
  background: linear-gradient(90deg, #f0f0f0 0%, #e0e0e0 100%);
  margin: 0;
}

.menu-text {
  font-size: 1rem;
  color: #1a1a1a;
}

.menu-arrow {
  font-size: 1.25rem;
  color: #999;
}

.logout-button {
  background: white;
  border-radius: 1rem;
  padding: max(2vh, 1rem) max(3vw, 1.25rem);
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;
  margin-top: max(1vh, 0.5rem);
  &:active {
    transform: scale(0.98);
  }
}

.logout-text {
  font-size: 1.0rem;
  color: #ff4757;
  font-weight: 500;
}

.logout-arrow {
  font-size: 1.25rem;
  color: #ff4757;
}

// 账户信息详情样式
.account-detail {
  gap: max(2vh, 1rem);
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  height: inherit;
}

.form-content {
  background: white;
  border-radius: 1rem;
  padding: max(1vh, 1rem) max(4vw, 1.5rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
  margin-bottom: max(1vh, 0.5rem);
}

.form-group {
  margin-bottom: max(1vh, 0.5rem);
  position: relative;
}

.form-label {
  display: block;
  font-size: 0.875rem;
  color: #1a1a1a;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-input {
  width: 100%;
  padding: max(2vh, 0.75rem) max(3vw, 1rem);
  background: #f8f9fa;
  border: 0.0625rem solid transparent;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  color: #1a1a1a;
  transition: all 0.3s ease;
  
  &:focus {
    border-color: #667eea;
    background: white;
    outline: none;
  }
  
  &:disabled {
    background: #f8f9fa;
    color: #666;
  }
}
.input-text {
  width: auto;
}

.email-field, .password-field {
  position: relative;
  display: flex;
  align-items: center;
}

.email-input, .password-input {
  padding-right: 2.5rem;
}

.field-icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-size: 1rem;
}

.password-toggle {
  position: absolute;
  right: 2.5rem;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-size: 1rem;
  cursor: pointer;
  padding: 0.25rem;
}

.edit-button {
  margin-top: 0.5rem;
  align-self: flex-end;
}

.edit-text {
  font-size: 0.75rem;
  color: #666;
  padding: 0.25rem 0.75rem;
  border: 0.0625rem solid #ddd;
  border-radius: 0.25rem;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    border-color: #667eea;
    color: #667eea;
  }
}

.toggle-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: max(2vh, 1rem);
}

.toggle-switch {
  cursor: pointer;
}

.toggle-track {
  width: 3rem;
  height: 1.5rem;
  background: #e0e0e0;
  border-radius: 1rem;
  position: relative;
  transition: all 0.3s ease;
  
  &.active {
    background: #4CAF50;
  }
}

.toggle-thumb {
  width: 1.25rem;
  height: 1.25rem;
  background: white;
  border-radius: 50%;
  position: absolute;
  top: 0.125rem;
  left: 0.125rem;
  transition: all 0.3s ease;
  
  &.active {
    left: 1.625rem;
  }
}

.toggle-text {
  font-size: 0.875rem;
  color: #1a1a1a;
  flex: 1;
}

.save-button-container {
  padding: max(0.5vh, 0.25rem) 0;
  flex-shrink: 0;
}

.save-button {
  width: 100%;
  padding: max(0.5vh, 0.25rem) max(4vw, 1.5rem);
  background: linear-gradient(to right, #667eea8a, #764ba2);
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.delete-account-button-container {
  padding: max(0.5vh, 0.25rem) 0;
  flex-shrink: 0;
  margin-top: max(1vh, 0.5rem);
}

.delete-account-button {
  width: 100%;
  padding: max(0.5vh, 0.25rem) max(4vw, 1.5rem);
  background: transparent;
  color: #ff4757;
  border: 0.0625rem solid #ff4757;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
    background: #fff5f5;
  }
  
  &:hover {
    background: #fff5f5;
  }
}

// 银行卡详情样式
.cards-detail {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  height: inherit;
}

// 订单详情样式
.orders-detail {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  height: inherit;
}

// 关于我们详情样式
.about-detail {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  height: inherit;
}

// 登录提示区域样式
.login-prompt {
  margin-bottom: max(1vh, 0.5rem);
}

.login-prompt-card {
  background: white;
  border-radius: 1rem;
  padding: max(2vh, 1rem) max(3vw, 1.25rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  border: 0.0625rem solid #e8e8e8;
  cursor: pointer;
  transition: all 0.3s ease;
  min-height: max(4vh, 3rem);
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  position: relative;

  &:hover {
    box-shadow: 0 0.25rem 0.75rem rgba(0, 0, 0, 0.1);
    transform: translateY(-0.0625rem);
  }

  &:active {
    transform: scale(0.98);
    background: #f8f9fa;
  }

  &:focus {
    outline: none;
    box-shadow: 0 0 0 0.125rem rgba(102, 126, 234, 0.2);
  }

  &:focus-visible {
    box-shadow: 0 0 0 0.125rem rgba(102, 126, 234, 0.4);
  }
}

.login-prompt-text {
  font-size: 1rem;
  font-weight: 500;
  color: #1a1a1a;
  flex: 1;
  text-align: left;
}

.login-prompt-icon {
  width: max(3vh, 2.5rem);
  height: max(3vh, 2.5rem);
  background: #f0f0f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.3s ease;
}

.login-prompt-icon .iconfont {
  font-size: 1.5rem;
  color: #666;
  transition: all 0.3s ease;
}

.login-prompt-card:hover .login-prompt-icon {
  background: #e8e8e8;
  transform: scale(1.05);
}

.login-prompt-card:hover .login-prompt-icon .iconfont {
  color: #667eea;
}

// 高对比度模式支持
@media (prefers-contrast: high) {
  .login-prompt-card {
    border: 0.125rem solid #000;
    background: #fff;
  }
  
  .login-prompt-text {
    color: #000;
    font-weight: 600;
  }
  
  .login-prompt-icon {
    background: #000;
  }
  
  .login-prompt-icon .iconfont {
    color: #fff;
  }

  .login-prompt-info-text {
    color: #000;
    font-weight: 500;
  }
}

// 减少动画模式支持
@media (prefers-reduced-motion: reduce) {
  .login-prompt-card,
  .login-prompt-icon,
  .login-prompt-icon .iconfont {
    transition: none;
  }
  
  .login-prompt-card:hover {
    transform: none;
  }
  
  .login-prompt-card:hover .login-prompt-icon {
    transform: none;
  }
}

// 打印模式支持
@media print {
  .login-prompt-card {
    box-shadow: none;
    border: 0.0625rem solid #000;
    background: #fff;
    break-inside: avoid;
  }
  
  .login-prompt-text {
    color: #000;
  }
  
  .login-prompt-icon {
    background: #ccc;
    border: 0.0625rem solid #000;
  }
  
  .login-prompt-icon .iconfont {
    color: #000;
  }

  .login-prompt-info-text {
    color: #000;
  }
}

// 深色模式支持
@media (prefers-color-scheme: dark) {
  .login-prompt-card {
    background: #2d2d2d;
    border-color: #444;
    color: #fff;
  }
  
  .login-prompt-text {
    color: #fff;
  }
  
  .login-prompt-icon {
    background: #444;
  }
  
  .login-prompt-icon .iconfont {
    color: #ccc;
  }
  
  .login-prompt-card:hover {
    background: #3d3d3d;
    border-color: #555;
  }
  
  .login-prompt-card:hover .login-prompt-icon {
    background: #555;
  }
  
  .login-prompt-card:hover .login-prompt-icon .iconfont {
    color: #667eea;
  }

  .login-prompt-info-text {
    color: #aaa;
  }
}

// 状态样式支持
.login-prompt-card {
  &.loading {
    opacity: 0.7;
    pointer-events: none;
    
    .login-prompt-icon {
      animation: pulse 1.5s ease-in-out infinite;
    }
  }
  
  &.error {
    border-color: #ff4757;
    background: #fff5f5;
    
    .login-prompt-text {
      color: #ff4757;
    }
    
    .login-prompt-icon {
      background: #ff4757;
      
      .iconfont {
        color: #fff;
      }
    }
  }
}

.login-prompt-info {
  &.loading .login-prompt-info-text {
    opacity: 0.7;
  }
  
  &.error .login-prompt-info-text {
    color: #ff4757;
  }
}

// 脉冲动画
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.login-prompt-info {
  margin-top: max(1vh, 0.5rem);
  text-align: center;
  transition: all 0.3s ease;
}

.login-prompt-info-text {
  font-size: 0.8rem;
  color: #666;
  line-height: 1.4;
  opacity: 0.8;
  transition: all 0.3s ease;
}

.login-prompt-card:focus-visible + .login-prompt-info .login-prompt-info-text {
  opacity: 1;
  color: #667eea;
}

@media screen and (max-width: 21.875rem) {
  .main-content {
    padding: 0.5rem 1rem;
    gap: 0.5rem;
    height: calc(100vh - max(6vh, 3rem) - max(10vh, 5rem));
  }
  
  .menu-item {
    padding: 0.75rem 1rem;
  }
  
  .logout-button {
    padding: 0.75rem 1rem;
  }
  
  .form-content {
    padding: 1rem;
  }
  
  .form-input {
    padding: 0.5rem 0.75rem;
  }

  .login-prompt-card {
    padding: 0.75rem 1rem;
    min-height: 2.5rem;
  }

  .login-prompt-text {
    font-size: 0.9rem;
  }

  .login-prompt-icon {
    width: 2rem;
    height: 2rem;
  }

  .login-prompt-icon .iconfont {
    font-size: 1.2rem;
  }

  .login-prompt-info-text {
    font-size: 0.75rem;
  }

  // 触摸设备优化
  .login-prompt-card {
    min-height: 2.75rem; // 确保触摸区域足够大
    touch-action: manipulation; // 优化触摸响应
  }
}

@media screen and (max-height: 43.75rem) {
  .main-content {
    padding: 0.5rem 1.25rem;
    gap: 0.5rem;
    height: calc(100vh - max(6vh, 3rem) - max(10vh, 5rem));
  }
  
  .form-content {
    padding: 1rem 1.5rem;
  }

  .login-prompt-card {
    padding: 0.75rem 1.25rem;
    min-height: 2.75rem;
  }

  .login-prompt-text {
    font-size: 0.95rem;
  }
}
</style> 