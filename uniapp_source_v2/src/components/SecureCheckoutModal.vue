<template>
  <view v-if="visible" class="secure-checkout-mask">
    <view class="secure-checkout-full">
      <!-- 加载效果 -->
      <view v-if="loading" class="loading-container">
        <view class="loading-icon iconfont icon-loading">
        </view>
        <text class="loading-text">{{ t('checkout.secureCheckout') }}</text>
      </view>
      
      <!-- 主要内容 -->
      <view v-else-if="!showOrderCompleted" class="checkout-content">
        <!-- 头部 -->
        <view class="checkout-header">
          <text class="checkout-title">{{ t('checkout.secureCheckout') }}</text>
          <view class="header-close-btn" @click="$emit('close')">
            <span class="close-icon iconfont icon-close"></span>
          </view>
        </view>
        
        <!-- 产品详情卡片 -->
        <view class="product-card">
          <view class="product-header">
            <text class="product-name">{{ productData.operator.title}}</text>
            <view class="product-visual">
              <view class="esim-card">
                <view class="card-logo" :style="{ backgroundImage: `url(${productData.operator.image_url})`,
                  height: '100%', backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }"></view>
                <!-- <view class="card-chip"></view>
                <view class="card-skyline"></view>
                <text class="card-desc">{{ t('checkout.stayConnected') }}</text>
                <text class="card-tag">{{ t('checkout.travelersChoice') }}</text> -->
              </view>
            </view>
          </view>
          
          <view class="product-specs">
            <view class="spec-row" style="align-items: flex-start;">
              <view class="spec-label">
                <span class="spec-icon iconfont icon-banbengengxin"></span>
                {{ t('esim.coverage') }}
              </view>
              <view 
                v-if="shouldShowCoverageClickable" 
                class="spec-value coverage-value coverage-clickable" 
                @click="handleCoverageClick"
              >
                {{ coverageDisplayText }}
              </view>
              <text v-else class="spec-value coverage-area">{{ coverageDisplayText }}</text>
            </view>
            <view class="spec-row">
              <view class="spec-label">
                <span class="spec-icon iconfont icon-a-shangchuanxiazai"></span>
                {{ t('esim.data') }}
              </view>
              <text class="spec-value">{{ productData.data }}</text>
            </view>
            <view class="spec-row">
              <view class="spec-label">
                <span class="spec-icon iconfont icon-youxiaoqi"></span>
                {{ t('esim.validity') }}
              </view>
              <text class="spec-value">{{ productData.validity + ' ' + t('common.day')}}</text>
            </view>
            <view class="spec-row">
              <view class="spec-label">
                <span class="spec-icon iconfont icon-taocan"></span>
                {{ t('order.price') }}
              </view>
              <text class="spec-value">{{ formatPrice(productData.price) }}</text>
            </view>
          </view>
        </view>
        
        <!-- 付款方式选择 -->
        <view class="payment-section">
          <text class="section-title">{{ t('payment.selectMethod') }}</text>
          <text class="section-desc">{{ t('checkout.selectPaymentDescription') }}</text>
          
          <view class="payment-method-card" @click="showPaymentModal">
            <view v-if="selectedPayment" class="selected-payment">
              <view class="payment-logo" :class="selectedPayment.type">
                <image 
                  v-if="selectedPayment.method === 'saved-card'"
                  :src="getPaymentLogoSrc(selectedPayment.type)" 
                  class="payment-logo-img"
                  mode="aspectFit"
                />
                <span v-else-if="selectedPayment.method === 'temp-payment' || selectedPayment.method === 'card-input'" class="temp-payment-icon iconfont icon-card"></span>
                <span v-else-if="selectedPayment.method === 'paypal'" class="paypal-text iconfont icon-cc-paypal"></span>
                <view v-else-if="selectedPayment.method === 'applepay'" class="applepay-icon-small">
                  <image :src="ApplePayLogo" alt="Apple Pay" class="applepay-img" mode="aspectFit" />
                </view>
              </view>
              <view class="payment-info">
                <text class="payment-name">{{ selectedPayment.name }}</text>
                <text v-if="selectedPayment.expiry" class="payment-expiry">{{ t('savedCards.expiryDate') }} {{ selectedPayment.expiry }}</text>
              </view>
                              <text class="change-btn">{{ t('checkout.change') }}</text>
            </view>
            <view v-else class="select-payment">
              <text>{{ t('payment.selectMethod') }}</text>
              <span class="arrow-icon"></span>
            </view>
          </view>
        </view>
        
        <!-- 设备兼容性确认 -->
        <view class="compatibility-section">
          <view class="checkbox-container">
            <view class="checkbox" :class="{ checked: deviceCompatible }" @click="toggleDeviceCompatible"></view>
            <text class="checkbox-text">
              {{ t('checkout.deviceCompatibilityText') }}
              <text class="learn-more" @click="showDeviceCompatibility">{{ t('checkout.learnMore') }}</text>
            </text>
          </view>
        </view>
      </view>
      
      <!-- 底部操作栏 -->
      <view class="checkout-footer" :class="{ 'english-layout': isEnglish }">
        <view class="amount-section">
          <text class="amount-label">{{ t('checkout.pendingAmount') }}</text>
          <text class="amount-value" :class="{ 'english-text': isEnglish }">{{ formatPrice(productData.price) }}</text>
          <!-- <span class="amount-arrow"></span> -->
        </view>
        <button class="complete-btn" :class="{ 'english-text': isEnglish }" @click="completeOrder" :disabled="submitting">
          <span v-if="submitting" class="loading-spinner"></span>
          {{ submitting ? t('checkout.creatingOrder') : t('checkout.completeOrder') }}
        </button>
      </view>
      
      <!-- 页面蒙层 Loading -->
      <view v-if="submitting" class="page-loading-mask">
        <view class="loading-submit-container">
          <view class="loading-icon iconfont icon-loading">
          </view>
          <text class="loading-text">{{ t('checkout.creatingOrder') }}</text>
        </view>
      </view>
    </view>
    
    <!-- 付款方式选择弹框 -->
    <PaymentMethodModal 
      v-if="showPaymentSelector"
      :visible="showPaymentSelector"
      @close="showPaymentSelector = false"
      @select-payment="selectPayment"
    />
    
    <!-- 设备兼容性弹框 -->
    <DeviceCompatibilityModal
      v-if="showDeviceModal"
      :visible="showDeviceModal"
      @close="showDeviceModal = false"
      @accept="acceptDeviceCompatibility"
    />
    
    <!-- 错误提示 -->
    <ErrorModal
      v-if="showError"
      :visible="showError"
      :message="errorMessage"
      @close="showError = false"
    />
    
    <!-- 订单完成弹框 -->
    <OrderCompletedModal
      v-if="showOrderCompleted"
      :visible="showOrderCompleted"
      :product-data="productDataLocal"
      :order-data="orderData"
      @close="handleOrderCompletedClose"
    />
    
    <!-- 覆盖范围详情弹框 -->
    <CoverageModal
      :visible="showCoverageModal"
      :countries="coverageCountries"
      :title="coverageModalTitle"
      :show-networks="false"
      @close="showCoverageModal = false"
    />
  </view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import PaymentMethodModal from './PaymentMethodModal.vue'
import DeviceCompatibilityModal from './DeviceCompatibilityModal.vue'
import ErrorModal from './ErrorModal.vue'
import OrderCompletedModal from './OrderCompletedModal.vue'
import CoverageModal from './CoverageModal.vue'
import { createOrder, createTopupOrder, verifyOrder, verifyTopupOrder } from '@/api/order.js'
import { getUserInfo } from '@/api/auth.js'
import { createPaymentOrder, confirmPayment, createPaymentWithSavedCard, verifyPaymentStatus, verifyAndFulfillOrder, verifyMergedOrder, payWithSavedCard } from '@/api/payment.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import { getSimUsage } from '@/api/order.js'
import ApplePayLogo from '@/static/img/Applepay.png'
import { getDiscountFromCache } from '@/utils/discount.js'
import { isNativeStripePaymentAvailable, presentNativeStripePayment } from '@/utils/native-payment.js'

const props = defineProps({
  visible: Boolean,
  productData: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['close', 'order-completed'])

// 响应式数据
const loading = ref(true)
const showPaymentSelector = ref(false)
const showDeviceModal = ref(false)
const showError = ref(false)
const errorMessage = ref('')
const selectedPayment = ref(null)
const deviceCompatible = ref(false)
const showOrderCompleted = ref(false)
const orderData = ref({})
const showCoverageModal = ref(false)
const productDataLocal = ref({})
const isEnglish = computed(() => getLocale() === 'en')
const submitting = ref(false)

// 格式化价格
const formatPrice = (price) => {
  if (!price) {
    return '$0.00 USD'
  }
  if (typeof price === 'object' && price !== null && price.formatted) {
    return price.formatted
  }
  let priceValue
  if (typeof price === 'string') {
    priceValue = parseFloat(price)
  } else if (typeof price === 'number') {
    priceValue = price
  } else {
    priceValue = parseFloat(price) || 0
  }
  if (isNaN(priceValue)) {
    return '$0.00 USD'
  }
  return `$${priceValue.toFixed(2)} USD`
}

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

const coverageModalTitle = computed(() => {
  return t('home.coverageTitle')
})

// 模拟加载效果
onMounted(() => {
  setTimeout(() => {
    loading.value = false
  }, 1000)

  // 测试AppsFlyer购买事件（测试用，可在生产环境移除）
  // 延迟一点执行，确保AppsFlyer SDK已初始化
  // setTimeout(() => {
  //   logAppsFlyerPurchase(29.99, 'USD', 'test-order-12345', 'sim')
  //   console.log('测试AppsFlyer购买事件已触发')
  // }, 1500)
})

// 显示付款方式选择
function showPaymentModal() {
  showPaymentSelector.value = true
}

// 选择付款方式
function selectPayment(payment) {
  selectedPayment.value = payment
  showPaymentSelector.value = false
}

// 显示设备兼容性信息
function showDeviceCompatibility() {
  showDeviceModal.value = true
}

// 接受设备兼容性
function acceptDeviceCompatibility() {
  deviceCompatible.value = true
  showDeviceModal.value = false
}

// 切换设备兼容性状态
function toggleDeviceCompatible() {
  deviceCompatible.value = !deviceCompatible.value
}

// 获取付款方式logo路径
function getPaymentLogoSrc(type) {
  const logoMap = {
    'UnionPay': '/static/img/UnionPay.svg',
    'Visa': '/static/img/visa.svg',
    'Mastercard': '/static/img/card3.svg',
    'American Express': '/static/img/amex.svg',
    'JCB': '/static/img/jcb.svg',
    'Discover': '/static/img/discover.svg'
  }
  return logoMap[type] || '/static/img/visa.svg' // 默认返回visa
}

// 完成订单
async function completeOrder() {
  if (!selectedPayment.value) {
    errorMessage.value = t('checkout.pleaseSelectPayment')
    showError.value = true
    return
  }
  
  if (!deviceCompatible.value) {
    errorMessage.value = t('checkout.pleaseConfirmDevice')
    showError.value = true
    return
  }
  // 防止重复提交
  if (submitting.value) {
    return
  }

  submitting.value = true

  try {
    // 获取套餐ID
    const operator = props.productData.operator || {}
    const packages = Array.isArray(operator.packages) ? operator.packages : []
    const selectedId = String(props.productData.id || '')
    const packageInfo = packages.find(p =>
      String(p.id || '') === selectedId || String(p.package_id || '') === selectedId
    )
    if (!packageInfo) {
      errorMessage.value = t('checkout.orderCreateFailed') || '无法找到所选套餐，请返回后重新选择'
      showError.value = true
      return
    }
    const packageId = packageInfo.package_id || packageInfo.id || props.productData.id
    const packageType = packageInfo.type || props.productData.type || 'sim'

    // 构建订单数据
    // 从localstorage中获取用户信息
    let userInfo = getUserInfo()

    if(packageType === 'sim'){
      const requestData = {
        userId: userInfo.id, // 这里应该从用户状态中获取实际的用户ID
        packageId: packageId,
        quantity: 1,
        description: `${packageInfo.title}`
      }
      if(props.productData.orderId){
        requestData.orderId = props.productData.orderId
      }
      // 调用创建订单API
      const response = await createOrder(requestData)

      if (response && response.success !== false) {
        console.log('订单创建成功:', response)
        const { id, price} = response.data;
        
        // 创建订单后进入 Stripe 或已保存银行卡支付流程
        await handlePayment(id, userInfo, packageType, packageId, packageInfo.title, price)

        // 直接设置订单数据并跳转到订单完成页面
        // orderData.value = {
        //   email: userInfo.email,
        //   result: response.data
        // }
        // if(response.data.sims.length > 0){
        //   let simUsage = await getSimUsage(response.data.sims[0].iccid)
        //   if(simUsage.success && simUsage.data){
        //     orderData.value.result.simUsage = simUsage.data.data;
        //   }
        // }else{
        //   orderData.value.result.simUsage = {};
        // }
        
        // // 显示订单完成页面
        // showOrderCompleted.value = true
        
        // // 触发订单完成事件（可选，用于父组件监听）
        // emit('order-completed', {
        //   product: props.productData,
        //   payment: selectedPayment.value,
        //   orderData: response.data
        // })
      } else {
        // API返回失败
        errorMessage.value = response?.message || t('checkout.orderCreateFailed')
        showError.value = true
      }
    }else if(packageType === 'topup'){
      let { iccid, esimPackage } = props.productData
      if(!iccid && esimPackage){
        iccid = esimPackage.sims[0].iccid
      }
      const requestData = {
        userId: userInfo.id,
        packageId: packageId,
        iccid: iccid, 
        description: packageInfo.title
      }
      if(props.productData.orderId){
        requestData.topupId = props.productData.orderId
      }
      const response = await createTopupOrder(requestData)
      if (response && response.success !== false) {
        console.log('充值订单创建成功:', response)
        const { id ,price} = response.data;
        
        // 调用支付流程
        await handlePayment(id, userInfo, packageType, packageId, packageInfo.title, price)
      } else {
        errorMessage.value = response?.message || t('checkout.orderCreateFailed')
        showError.value = true
      }
    }
  } catch (error) {
    console.error('创建订单失败:', error)
    errorMessage.value = t('checkout.orderCreateError') || '创建订单失败，请重试'
    showError.value = true
  } finally {
    submitting.value = false
  }
}

// 获取产品列表
function getProductList(productIds = []) {
  return new Promise((resolve, reject) => {
    uni.getProvider({
      service: 'payment',
      success: (res) => {
        const provider = res.providers.find(p => p.id === 'appleiap');
        if (provider) {
          provider.requestProduct(productIds, (products) => {
            resolve(products);
          }, (err) => {
            reject(err);
          });
        } else {
          reject(new Error('Apple IAP provider not found'));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 请求支付
function requestPayment(orderInfo) {
  return new Promise((resolve, reject) => {
    uni.requestPayment({
      provider: 'appleiap',
      orderInfo: orderInfo,
      success: (res) => {
        resolve(res);
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 开始支付流程
function startPay(productId, productIds = []) {
  return new Promise((resolve, reject) => {
    getProductList(productIds).then((products) => {
      const product = products.find(p => p.productid === productId);
      if (product) {
        requestPayment({ productid: productId }).then((res) => {
          resolve(res);
        }).catch((err) => {
          reject(err);
        });
      } else {
        reject(new Error('Product not found'));
      }
    }).catch((err) => {
      reject(err);
    });
  });
}

async function handlePayment(orderId, userInfo, type, packageId, description, price) {
  try {
    // 根据选择的支付方式进行不同的处理
    if (selectedPayment.value.method === 'applepay') {
      // 苹果支付流程
      await handleApplePayment(orderId, userInfo, type, packageId, description, price)
    } else if (selectedPayment.value.method === 'saved-card') {
      // 使用已保存银行卡支付流程
      await handleSavedCardPayment(orderId, userInfo, type, packageId, description)
    } else if (selectedPayment.value.method === 'temp-payment' || selectedPayment.value.method === 'card-input') {
      // 临时支付流程（原有逻辑）
      await handleStripePayment(orderId, userInfo, type, packageId, description, price)
    } else {
      throw new Error('不支持的支付方式')
    }
  } catch (error) {
    console.error('支付流程失败:', error)
    errorMessage.value = error.message || t('checkout.paymentFailed') || '支付失败，请重试'
    showError.value = true
  }
}

// 处理苹果支付
async function handleApplePayment(orderId, userInfo, type, packageId, description, price) {
  try {
    // 使用新的支付流程：先查询产品列表，再请求支付
    const productId = 'com.joyelleasia.esim.data.' + price; // 苹果后台配置的商品ID
    console.log('苹果支付流程，产品ID:', productId);
    const productIds = [productId]; // 可以传入多个产品ID
    
    const paymentResult = await startPay(productId, productIds);
    
    // 获取支付凭证
    const receipt = paymentResult.transactionReceipt;
    console.log('苹果支付成功，receipt:', receipt);
    
    // 根据订单类型调用不同的验证接口
    let receiptVerify;
    if (type === 'sim') {
      receiptVerify = await verifyOrder({ receipt, orderId });
    } else if (type === 'topup') {
      receiptVerify = await verifyTopupOrder({ receipt, topupId: orderId });
    }

    console.log('后端接口返回的receiptVerify：', receiptVerify);
    
    if (receiptVerify.success) {
      await handlePaymentSuccess(receiptVerify.data, userInfo, type)
    } else {
      // 验证失败
      errorMessage.value = receiptVerify.message || t('checkout.paymentVerificationFailed')
      showError.value = true
    }
  } catch (error) {
    console.error('苹果支付流程失败:', error);
    
    // 根据错误类型显示不同的错误信息
    if (error.message === 'Apple IAP provider not found') {
      errorMessage.value = t('checkout.applePayNotSupported') || '不支持苹果支付'
    } else if (error.message === 'Product not found') {
      errorMessage.value = t('checkout.productNotFound') || '产品未找到'
    } else {
      errorMessage.value = t('checkout.paymentFailed') || '支付失败，请重试'
    }
    
    showError.value = true
  }
}

// 处理已保存银行卡支付
async function handleSavedCardPayment(orderId, userInfo, type, packageId, description) {
  try {
    // 使用新的payWithSavedCard接口，自动完成支付和履约
    const paymentResult = await payWithSavedCard(
      selectedPayment.value.id, // bankCardId
      orderId, // orderId
      type // orderType
    )
    
    if (paymentResult && paymentResult.success !== false) {
      await handlePaymentSuccess(paymentResult.data.fulfillResult, userInfo, type)
    } else {
      errorMessage.value = paymentResult?.message || t('checkout.paymentFailed') || '支付失败'
      showError.value = true
    }
  } catch (error) {
    console.error('已保存银行卡支付流程失败:', error)
    errorMessage.value = error.message || '支付失败，请重试'
    showError.value = true
  }
}

// 处理Stripe银行卡支付
async function handleStripePayment(orderId, userInfo, type, packageId, description, price) {
  try {
    // 创建支付订单获取PaymentIntent
    const paymentData = {
      // amount: parseFloat(props.productData.price),
      amount: parseFloat(price),
      currency: 'USD',
      description: description,
      bankCardId: selectedPayment.value.id, // 银行卡ID
      userId: userInfo.id,
      metadata: {
        order_id: orderId,
        package_id: packageId,
        type: type
      }
    }
    
    const paymentOrder = await createPaymentOrder(paymentData)
    
    if (paymentOrder && paymentOrder.success !== false) {
      // 构建Stripe支付订单信息
      let data = paymentOrder.data
      const orderInfo = {
        customer: data.customer || '', // Stripe的Customer对象
        ephemeralKey: data.ephemeralKey || '', // Stripe的Customer Ephemeral Key
        isAllowDelay: data.isAllowDelay || false, // 是否支持延迟支付
        merchantName: data.merchantName || 'eSIM Store', // 商户名称
        paymentIntent: data.paymentIntent || '', // PaymentIntent的client_secret
        publishKey: data.publishKey || '', // 公钥
        billingDetails: data.billingDetails || {
          name: userInfo.username || userInfo.firstName || '',
          email: userInfo.email || '',
          phone: userInfo.phone || '',
          address: {
            city: userInfo.city || '',
            country: userInfo.country || 'CN',
            line1: userInfo.address || '',
            line2: '',
            postalCode: userInfo.postalCode || '',
            state: userInfo.state || ''
          }
        }
      }
      
      console.log('Stripe支付订单信息:', orderInfo)
      
      // Android WebView 使用原生 Stripe PaymentSheet，卡号不会进入 WebView。
      // 其他 UniApp 目标继续使用原有 provider 回退流程。
      let paymentResult
      if (isNativeStripePaymentAvailable()) {
        const paymentIntentClientSecret = data.paymentIntent || data.paymentIntentClientSecret || ''
        const paymentIntentId = data.paymentIntentId || String(paymentIntentClientSecret).split('_secret_')[0]
        paymentResult = await presentNativeStripePayment({
          requestId: `stripe-${orderId}-${Date.now()}`,
          publishableKey: data.publishKey || data.publishableKey || '',
          paymentIntentClientSecret,
          merchantDisplayName: data.merchantName || 'JoyeSIM'
        })
        paymentResult.paymentIntentId = paymentIntentId
      } else {
        paymentResult = await requestStripePayment(orderInfo)
      }
      console.log('Stripe支付结果:', paymentResult)
      
      if (paymentResult && paymentResult.success) {
        // 使用合并验证并履约订单接口（推荐使用）
        console.log('开始验证并履约订单，paymentIntentId:', paymentResult.paymentIntentId, 'orderId:', orderId, 'orderType:', type);
        const receiptVerify = await verifyMergedOrder(paymentResult.paymentIntentId, orderId, type);
        
        console.log('后端接口返回的receiptVerify：', receiptVerify);
        
        if (receiptVerify && receiptVerify.success) {
          await handlePaymentSuccess(receiptVerify.data, userInfo, type)
        } else {
          errorMessage.value = receiptVerify?.message || t('checkout.paymentVerificationFailed')
          showError.value = true
        }
      } else {
        errorMessage.value = paymentResult?.message || t('checkout.paymentFailed')
        showError.value = true
      }
    } else {
      errorMessage.value = paymentOrder?.message || t('checkout.paymentFailed')
      showError.value = true
    }
  } catch (error) {
    console.error('Stripe支付流程失败:', error)
    errorMessage.value = error.message || t('checkout.paymentFailed') || '支付失败，请重试'
    showError.value = true
  }
}

// 检查是否支持Stripe支付
function getStripeProvider() {
  return new Promise((resolve) => {
    uni.getProvider({
      service: 'payment',
      success: function(res) {
        console.log('支付提供商:', res)
        // 检查provider数组是否包含stripe
        const hasStripe = res.provider && res.provider.includes('stripe')
        resolve(hasStripe)
      },
      fail: function(err) {
        console.error('获取支付提供商失败:', err)
        resolve(false)
      }
    })
  })
}

// 发起Stripe支付
function requestStripePayment(orderInfo) {
  return new Promise((resolve, reject) => {
    uni.requestPayment({
      provider: 'stripe',
      orderInfo: orderInfo,
      success: function(res) {
        // 从支付结果中提取PaymentIntent ID
        const paymentIntentId = res.paymentIntentId || orderInfo.paymentIntent
        resolve({
          success: true,
          paymentIntentId: paymentIntentId,
          result: res
        })
      },
      fail: function(err) {
        // "errMsg": "requestPayment:fail 用户取消,https://ask.dcloud.net.cn/article/282","code": -2
        console.error('Stripe支付失败:', err)
        resolve({
          success: false,
          message: getPaymentErrorMessage(err),
          error: err
        })
      }
    })
  })
}

// 根据错误码获取国际化的错误消息
function getPaymentErrorMessage(err) {
  // 根据错误码返回相应的国际化消息
  switch (err.code) {
    case -2:
      // 用户取消
      return t('payment.error.userCancelled')
    case -1:
      // 网络错误
      return t('payment.error.networkError')
    case -3:
      // 支付失败
      return t('payment.error.paymentFailed')
    case -4:
      // 银行卡信息无效
      return t('payment.error.invalidCard')
    case -5:
      // 余额不足
      return t('payment.error.insufficientFunds')
    case -6:
      // 银行卡已过期
      return t('payment.error.cardExpired')
    case -7:
      // 银行卡被拒绝
      return t('payment.error.cardDeclined')
    case -8:
      // 支付超时
      return t('payment.error.timeout')
    case -9:
      // 系统错误
      return t('payment.error.systemError')
    default:
      // 未知错误，尝试从errMsg中提取信息
      if (err.errMsg) {
        if (err.errMsg.includes('用户取消')) {
          return t('payment.error.userCancelled')
        } else if (err.errMsg.includes('网络')) {
          return t('payment.error.networkError')
        } else if (err.errMsg.includes('超时')) {
          return t('payment.error.timeout')
        }
      }
      return t('payment.error.unknown')
  }
}

// 记录AppsFlyer购买事件
function logAppsFlyerPurchase(revenue, currency = 'USD', orderId = null, orderType = null) {
  try {
    // #ifdef APP-PLUS
    const appsFlyer = uni.requireNativePlugin('sn-appsflyer')
    
    // 确保revenue是纯数字格式（移除任何逗号、货币符号等）
    // AppsFlyer支持精确到小数点后5位的收入值
    const cleanRevenue = parseFloat(String(revenue).replace(/[^\d.-]/g, '')) || 0
    
    // 构建事件参数
    const eventValues = {
      af_revenue: cleanRevenue, // 必填：购买金额（纯数字，不能包含逗号、货币符号）
      af_currency: currency || 'USD' // 必填：货币代码
    }
    
    // 可选参数：订单相关信息
    if (orderId) {
      eventValues.af_content_id = String(orderId) // 订单ID
    }
    
    if (orderType) {
      eventValues.af_content_type = orderType // 订单类型（sim或topup）
    }
    
    // 记录购买事件
    appsFlyer.logEvent(
      {
        eventName: 'af_purchase', // 事件名
        eventValues: eventValues // 事件数据，键值对
      },
      (e) => {
        if (e.code === 0) {
          console.log('AppsFlyer 购买事件记录成功:', {
            revenue: cleanRevenue,
            currency: currency,
            orderId: orderId
          })
        } else {
          console.error('AppsFlyer 购买事件记录失败:', e)
        }
      }
    )
    // #endif
  } catch (error) {
    console.error('记录AppsFlyer购买事件异常:', error)
  }
}

// 处理支付成功后的逻辑
async function handlePaymentSuccess(resultData, userInfo, type) {
  try {
    // 设置订单数据用于显示
    orderData.value = {
      email: userInfo.email,
      result: resultData
    }
    
    // 获取价格信息（优先从resultData获取，否则从productData获取）
    const revenue = resultData?.is_first_order ? resultData?.price : resultData?.discounted_price
    const currency = 'USD' // 默认货币为USD，可根据实际情况调整
    const orderId = resultData?.id || resultData?.orderId
    
    // 记录AppsFlyer购买事件（仅Stripe支付成功后记录）
    // 检查是否为Stripe支付方式（temp-payment 和 card-input 都是通过Stripe处理的）
    if (selectedPayment.value && 
        (selectedPayment.value.method === 'temp-payment' || 
         selectedPayment.value.method === 'card-input')) {
      logAppsFlyerPurchase(revenue, currency, orderId, type)
    }

    // 获取 SIM 使用情况
    if (type === 'sim' && resultData.sims && resultData.sims.length > 0) {
      let simUsage = await getSimUsage(resultData.sims[0].iccid)
      if(simUsage.success && simUsage.data){
        resultData.simUsage = simUsage.data;
      }
    } else if (type === 'topup') {
      // 对于 topup 订单，从 productData 中获取 iccid
      let { esimPackage,iccid } = props.productData
      if(!iccid && esimPackage){
        iccid = esimPackage.sims[0].iccid
      }
      let simUsage = await getSimUsage(iccid)
      if(simUsage.success && simUsage.data){
        resultData.simUsage = simUsage.data;
      }
    }
    productDataLocal.value = {
      ...props.productData,
      price: revenue
    }
    // 显示订单完成页面
    showOrderCompleted.value = true

    // 触发订单完成事件（可选，用于父组件监听）
    emit('order-completed', {
      product: props.productData,
      payment: selectedPayment.value,
      orderData: resultData
    })
  } catch (error) {
    console.error('处理支付成功逻辑失败:', error)
    errorMessage.value = t('checkout.orderProcessFailed') || '订单处理失败'
    showError.value = true
  }
}

// 处理订单完成页面关闭
function handleOrderCompletedClose() {
  showOrderCompleted.value = false
  // 关闭 OrderCompletedModal 后，关闭整个 SecureCheckoutModal
  // 这会触发父组件（PackageDetail）的 handleSecureCheckoutClose
  emit('close')
}
</script>

<style scoped lang="scss">
.secure-checkout-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100dvh;
  background: rgba(0, 0, 0, 0.35);
  z-index: 10001;
  display: flex;
  align-items: center;
  justify-content: center;
}

.secure-checkout-full {
  width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  box-sizing: border-box;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  position: relative;
  max-width: 100vw;
  margin: 0;
  /* 为iPhone状态栏预留空间 */
  padding-top: env(safe-area-inset-top, max(4vh, 2rem));
  /* 确保在Android设备上也有适当的顶部间距 */
  padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
}

// 加载效果
.loading-container,.loading-submit-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: #fff;
}
.loading-submit-container{
  width: 100%;
}

.loading-icon {
  width: max(10vw, 4rem);
  height: max(10vw, 4rem);
  // background: #f8f9fa;
  border-radius: max(2vh, 0.8rem);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: max(2vh, 1rem);
  animation: pulse 2s infinite;
}

.icon-loading{
  font-size: max(5vw, 2rem);
  color: #1a1a1a;
  animation: rotate 1.5s linear infinite;
}

@keyframes pulse {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.05);
    opacity: 0.8;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.chip-icon {
  width: max(5vw, 2rem);
  height: max(5vw, 2rem);
  background: #666;
  border-radius: max(0.75vw, 0.3rem);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: max(0.5vh, 0.2rem);
    left: max(0.5vh, 0.2rem);
    right: max(0.5vh, 0.2rem);
    bottom: max(0.5vh, 0.2rem);
    background: #999;
    border-radius: max(0.25vw, 0.1rem);
  }
  
  &::after {
    content: '';
    position: absolute;
    top: max(1vh, 0.4rem);
    left: max(1vh, 0.4rem);
    right: max(1vh, 0.4rem);
    bottom: max(1vh, 0.4rem);
    background: #ccc;
    border-radius: max(0.125vw, 0.05rem);
  }
}

.loading-text {
  font-size: max(3vw, 1.1rem);
  color: #1a1a1a;
  font-weight: 500;
  animation: fadeInOut 2s infinite;
}

@keyframes fadeInOut {
  0% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0.6;
  }
}

// 主要内容
.checkout-content {
  flex: 1;
  overflow-y: auto;
  box-sizing: border-box;
  padding: max(2vh, 1rem) max(2vh, 1rem) calc(7rem + env(safe-area-inset-bottom, 0px));
}

.checkout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(1.5vh, 0.75rem) max(3vw, 1.5rem);
  // padding: 1.2rem 1.5rem 0.5rem 1.5rem;
  background: #fff;
  border-bottom: 1px solid #eee;
  /* 确保头部不会被状态栏遮挡 */
  position: sticky;
  top: 0;
  z-index: 10;
}

.checkout-title {
  font-size: max(3.5vw, 1.2rem);
  font-weight: 600;
  color: #333;
}

.header-close-btn {
  width: max(5vw, 2rem);
  height: max(5vw, 2rem);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: background 0.2s;
}

.header-close-btn:hover {
  background: #f5f5f5;
}

.close-icon {
  font-size: max(4vw, 1.5rem);
  color: #666;
  font-weight: 300;
}

// 产品卡片
.product-card {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  border-bottom-left-radius: max(1vh, 0.5rem);
  border-bottom-right-radius: max(1vh, 0.5rem);
  padding: max(3vh, 1.5rem);
  margin-bottom: max(3vh, 1.5rem);
  color: #fff;
  box-shadow: 0 max(1vh, 8rpx) max(3vh, 24rpx) rgba(0, 0, 0, 0.1);
}

.product-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: max(2vh, 1rem);
  align-items: center;
}

.product-name {
  font-size: max(4vw, 1.5rem);
  font-weight: 700;
}

.product-visual {
  position: relative;
}

.esim-card {
  width: max(20vw, 8rem);
  height: max(12vw, 5rem);
  // background: #fff;
  border-radius: max(1vh, 0.5rem);
  // padding: max(1vh, 0.5rem);
  position: relative;
  color: #333;
}

.card-logo {
  font-size: max(2vw, 0.8rem);
  font-weight: 600;
  margin-bottom: max(0.5vh, 0.2rem);
}

.card-chip {
  width: max(2.5vw, 1rem);
  height: max(2vw, 0.8rem);
  background: #666;
  border-radius: max(0.25vw, 0.1rem);
  position: absolute;
  top: max(1vh, 0.5rem);
  right: max(1vh, 0.5rem);
}

.card-skyline {
  width: max(7.5vw, 3rem);
  height: max(4vw, 1.5rem);
  background: linear-gradient(to top, #333, #666);
  border-radius: max(0.5vw, 0.2rem);
  margin-bottom: max(0.5vh, 0.2rem);
}

.card-desc {
  font-size: max(1.5vw, 0.6rem);
  color: #666;
  display: block;
}

.card-tag {
  font-size: max(1.25vw, 0.5rem);
  background: #e74c3c;
  color: #fff;
  padding: max(0.25vh, 0.1rem) max(0.75vw, 0.3rem);
  border-radius: max(0.5vw, 0.2rem);
  display: inline-block;
}

.product-specs {
  display: flex;
  flex-direction: column;
  gap: max(1.5vh, 0.8rem);
}

.spec-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.spec-label {
  display: flex;
  align-items: center;
  font-size: max(2.5vw, 0.9rem);
  align-self: center;
}

.spec-icon {
  width: max(2.5vw, 1rem);
  height: max(2.5vw, 1rem);
  margin-right: max(1vw, 0.5rem);
  border-radius: 50%;
  display: inline-block;
}

.globe-icon::before {
  content: '🌐';
  font-size: 0.6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.data-icon::before {
  content: '↕';
  font-size: 0.6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.calendar-icon::before {
  content: '📅';
  font-size: 0.6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.price-icon::before {
  content: '💰';
  font-size: 0.6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.spec-value {
  font-weight: 500;
  font-size: max(2.5vw, 0.9rem);
  text-align: right;
  color: #fff;
}

.coverage-area {
  font-size: max(0.875rem, 22rpx);
  font-weight: 500;
  color: #fff;
  display: block;
}

.coverage-value {
  border: 1px dashed #ffffff;
  padding: max(0.2rem, 4rpx) max(0.5rem, 10rpx);
  border-radius: max(0.3rem, 6rpx);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: max(0.875rem, 22rpx);
  display: inline-block;
}

.coverage-clickable {
  cursor: pointer;
}

.coverage-value:active {
  background-color: rgba(255, 255, 255, 0.1);
  transform: scale(0.98);
}

// 付款方式部分
.payment-section {
  background: #fff;
  border-radius: 1rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
}

.section-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 0.5rem;
}

.section-desc {
  font-size: 0.9rem;
  color: #666;
  display: block;
  margin-bottom: 1rem;
}

.payment-method-card {
  background: #f8f9fa;
  border-radius: 0.5rem;
  padding: 1rem 0.5rem;
  cursor: pointer;
  transition: background 0.2s;
}

.selected-payment {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.payment-logo {
  width: 2.5rem;
  height: 1.5rem;
  border-radius: 0.3rem;
  margin-right: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  // background: #f8f9fa;
  // border: 1px solid #eee;
}

.payment-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

// .payment-logo .iconfont {
//   font-size: 1.2rem;
//   color: #0070ba;
// }

.payment-logo .paypal-text {
  // font-size: 0.8rem;
  // font-weight: 600;
  // color: #0070ba;
  // background: linear-gradient(45deg, #0070ba, #1546a0);
  // -webkit-background-clip: text;
  // -webkit-text-fill-color: transparent;
  // background-clip: text;

  font-size: 2rem;
}

.payment-logo .temp-payment-icon {
  font-size: 1.2rem;
  // color: #764ba2;
}

.applepay-icon-small {
  width: max(2.5rem, 50rpx);
  height: max(1.5rem, 30rpx);
  border-radius: max(0.3rem, 6rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
}

.applepay-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.payment-info {
  flex: 1;
}

.payment-name {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
  display: block;
}

.payment-expiry {
  font-size: 0.8rem;
  color: #666;
  display: block;
}

.change-btn {
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 0.5rem;
  padding: 0.3rem 0.8rem;
  font-size: 0.8rem;
  color: #333;
}

.select-payment {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #666;
  font-size: 0.9rem;
}

.arrow-icon {
  width: 0.8rem;
  height: 0.8rem;
  border-right: 2px solid #999;
  border-top: 2px solid #999;
  transform: rotate(45deg);
}

// 设备兼容性部分
.compatibility-section {
  background: #fff;
  border-radius: 1rem;
  padding: 1.5rem;
  margin-bottom: 1rem;
}

.checkbox-container {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
}

.checkbox {
  width: 1.2rem;
  height: 1.2rem;
  border: 2px solid #ddd;
  border-radius: 0.2rem;
  margin-top: 0.1rem;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.checkbox.checked {
  background: #764ba2;
  border-color: #764ba2;
}

.checkbox.checked::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #fff;
  font-size: 0.8rem;
  font-weight: bold;
}

.checkbox-text {
  font-size: 0.9rem;
  color: #333;
  line-height: 1.4;
  flex: 1;
}

.learn-more {
  color: #007bff;
  text-decoration: underline;
  cursor: pointer;
}

// 底部操作栏
.checkout-footer {
  background: #fff;
  border-top: 1px solid #ddd;
  padding: 0.5rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  padding-bottom: calc(0.5rem + env(safe-area-inset-bottom, 0px));
  gap: 2rem;
}

.amount-section {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.amount-label {
  font-size: 0.9rem;
  color: #666;
}

.amount-value {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
}

.amount-arrow {
  width: 0.6rem;
  height: 0.6rem;
  border-right: 2px solid #999;
  border-top: 2px solid #999;
  transform: rotate(45deg);
}

.complete-btn {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 0.5rem;
  padding: 0rem 1rem;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 6rem;
  justify-content: center;
}

.complete-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* 英文状态下的特定样式 */
.checkout-footer.english-layout {
  gap: 0.5rem;
}

.amount-value.english-text {
  white-space: nowrap;
}

.complete-btn.english-text {
  white-space: nowrap;
}

.loading-spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid #fff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

// 页面蒙层 Loading
.page-loading-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: 10003;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 600px) {
  .secure-checkout-full {
    max-width: 100vw;
  }
}

/* iOS设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 2) {
  .secure-checkout-full {
    padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
  }
  
  .checkout-content {
    -webkit-overflow-scrolling: touch;
  }
}

/* Android设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 1.5) {
  .secure-checkout-full {
    padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
  }
}
</style>
