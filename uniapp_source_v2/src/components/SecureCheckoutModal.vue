<template>
  <view v-if="visible" class="secure-checkout-mask" :style="{ bottom: bottomInset }">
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
          <view class="checkbox-container" @click="toggleDeviceCompatible" role="checkbox" :aria-checked="deviceCompatible">
            <view class="checkbox" :class="{ checked: deviceCompatible }"></view>
            <text class="checkbox-text">
              {{ t('checkout.deviceCompatibilityText') }}
              <text class="learn-more" @click.stop="showDeviceCompatibility">{{ t('checkout.learnMore') }}</text>
            </text>
          </view>
        </view>
      </view>

      <view v-if="!showOrderCompleted" class="checkout-diagnostic-status" aria-live="polite">
        <text>{{ diagnosticBuild }} · 原生支付：{{ nativePaymentAvailable ? '可用' : '不可用' }}</text>
        <text>{{ paymentStageText }}</text>
      </view>

      <!-- 底部操作栏 -->
      <view v-if="!loading && !showOrderCompleted" class="checkout-footer" :class="{ 'english-layout': isEnglish }">
        <view class="amount-section">
          <text class="amount-label">{{ t('checkout.pendingAmount') }}</text>
          <text class="amount-value" :class="{ 'english-text': isEnglish }">{{ formatPrice(productData.price) }}</text>
          <!-- <span class="amount-arrow"></span> -->
        </view>
        <button class="complete-btn" :class="{ 'english-text': isEnglish }" @click="completeOrder" :disabled="submitting || uncertainOrderState">
          <span v-if="submitting" class="loading-spinner"></span>
          {{ uncertainOrderState ? '请先检查订单' : submitting ? t('checkout.creatingOrder') : t('checkout.completeOrder') }}
        </button>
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
    
    <!-- Local highest-layer dialog; do not rely on a toast hidden below nested modals. -->
    <view v-if="showError" class="checkout-error-mask" @click.stop>
      <view class="checkout-error-dialog" role="alertdialog" aria-modal="true">
        <text class="checkout-error-title">付款未能继续</text>
        <view class="checkout-error-content"><text class="checkout-error-message">{{ diagnosticErrorMessage }}</text></view>
        <button class="checkout-error-close" @click="showError = false">知道了</button>
      </view>
    </view>
    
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
import { ref, onMounted, onUnmounted, onErrorCaptured, computed } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import PaymentMethodModal from './PaymentMethodModal.vue'
import DeviceCompatibilityModal from './DeviceCompatibilityModal.vue'
import OrderCompletedModal from './OrderCompletedModal.vue'
import CoverageModal from './CoverageModal.vue'
import { createOrder, createTopupOrder, verifyOrder, verifyTopupOrder } from '@/api/order.js'
import { getUserInfo, checkLoginStatus } from '@/api/auth.js'
import { createPaymentOrder, confirmPayment, createPaymentWithSavedCard, verifyPaymentStatus, verifyAndFulfillOrder, verifyMergedOrder, payWithSavedCard } from '@/api/payment.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import { getSimUsage } from '@/api/order.js'
import ApplePayLogo from '@/static/img/Applepay.png'
import { getDiscountFromCache } from '@/utils/discount.js'
import { isNativeStripePaymentAvailable, presentNativeStripePayment } from '@/utils/native-payment.js'
import { CHECKOUT_DIAGNOSTIC_BUILD, safeCheckoutMessage, checkoutFailure, unwrapCheckoutResponse, awaitCheckoutStep, useCheckoutBottomInset } from '@/utils/checkout-diagnostics.js'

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
const uncertainOrderState = ref(false)
const bottomInset = useCheckoutBottomInset()
const diagnosticBuild = CHECKOUT_DIAGNOSTIC_BUILD
const nativePaymentAvailable = computed(() => isNativeStripePaymentAvailable())
const paymentStage = ref('READY')
const paymentStageText = ref('等待选择付款方式并确认设备兼容性')
const paymentTrace = ref([])
const failureCode = ref('')
const diagnosticErrorMessage = computed(() => [
  diagnosticBuild,
  `阶段：${paymentStage.value} / ${paymentStageText.value}`,
  `错误码：${failureCode.value || 'CHECKOUT_ERROR'}`,
  safeCheckoutMessage(errorMessage.value),
  `付款方式：${selectedPayment.value?.method || '未选择'}；设备确认：${deviceCompatible.value ? '已勾选' : '未勾选'}`,
  `原生 Stripe 桥接：${isNativeStripePaymentAvailable() ? '可用' : '不可用'}`,
  `流程：${paymentTrace.value.join(' → ')}`
].join('\n'))

function setPaymentStage(code, text) {
  paymentStage.value = code
  paymentStageText.value = text
  paymentTrace.value = [...paymentTrace.value.slice(-7), code]
}

function capturePaymentError(error) {
  failureCode.value = String(error?.code || 'CHECKOUT_ERROR')
  errorMessage.value = safeCheckoutMessage(error?.message || error?.errMsg || error)
  if (['REQUEST_TIMEOUT', 'PAYMENT_RESULT_TIMEOUT'].includes(failureCode.value) || ['VERIFY_PAYMENT', 'FULFILL_ORDER'].includes(paymentStage.value)) {
    uncertainOrderState.value = true
    if (['VERIFY_PAYMENT', 'FULFILL_ORDER'].includes(paymentStage.value)) {
      errorMessage.value = `Stripe 已返回付款完成，但订单状态未能确认。请先检查订单，不要再次付款。\n${errorMessage.value}`
    }
  }
  showError.value = true
}

function captureRuntimeError(event) {
  if (!props.visible || showOrderCompleted.value) return
  capturePaymentError(event.reason || event.error || event.message || '运行时异常')
}

onErrorCaptured((error) => { capturePaymentError(error); return false })
onMounted(() => {
  if (typeof window === 'undefined') return
  document.getElementById('joyesim-api-diagnostic')?.remove()
  window.addEventListener('error', captureRuntimeError)
  window.addEventListener('unhandledrejection', captureRuntimeError)
})
onUnmounted(() => {
  if (typeof window === 'undefined') return
  window.removeEventListener('error', captureRuntimeError)
  window.removeEventListener('unhandledrejection', captureRuntimeError)
})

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
  setPaymentStage('PAYMENT_SELECTED', '已选择付款方式，请确认设备兼容性后点击完成订单')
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

// Complete Order is the only button that creates an order and starts payment.
async function completeOrder() {
  if (submitting.value || uncertainOrderState.value) return
  paymentTrace.value = []
  failureCode.value = ''
  showError.value = false
  setPaymentStage('VALIDATE', '已收到购买点击，正在检查付款方式和设备确认')
  submitting.value = true
  try {
    if (!selectedPayment.value) throw checkoutFailure('PAYMENT_NOT_SELECTED', t('checkout.pleaseSelectPayment'))
    if (!deviceCompatible.value) throw checkoutFailure('DEVICE_NOT_CONFIRMED', t('checkout.pleaseConfirmDevice'))
    const userInfo = getUserInfo()
    if (!checkLoginStatus() || !userInfo?.id) throw checkoutFailure('LOGIN_REQUIRED', '登录信息已失效，请重新登录后再购买')
    // H5 has no UniApp native payment provider. Fail visibly before creating any order.
    if (['temp-payment', 'card-input'].includes(selectedPayment.value.method) &&
        !isNativeStripePaymentAvailable() && typeof plus === 'undefined') {
      throw checkoutFailure('BRIDGE_UNAVAILABLE', '未检测到 Android 原生 Stripe 付款接口（JoyePayment）。请确认重新编译并安装的是最新轻量版工程，而不是仅刷新网页。')
    }
    const packages = props.productData.operator?.packages || []
    const selectedId = String(props.productData.id ?? '')
    const packageInfo = Array.isArray(packages) && selectedId ? packages.find(p =>
      (p.id != null && String(p.id) === selectedId) ||
      (p.package_id != null && String(p.package_id) === selectedId)
    ) : null
    if (!packageInfo) throw checkoutFailure('PACKAGE_NOT_FOUND', '无法找到所选套餐，请返回后重新选择')
    const packageId = packageInfo.package_id || packageInfo.id
    const packageType = packageInfo.type || props.productData.type || 'sim'
    if (!['sim', 'topup'].includes(packageType)) throw checkoutFailure('UNSUPPORTED_PACKAGE_TYPE', `不支持的套餐类型：${packageType}`)
    setPaymentStage('CREATE_ORDER', '正在创建订单（不会自动重试）')
    // Give the WebView a chance to render before the synchronous Android API bridge call.
    await new Promise(resolve => setTimeout(resolve, 50))
    let response
    if (packageType === 'sim') {
      response = await awaitCheckoutStep(createOrder({
        userId: userInfo.id, packageId, quantity: 1, description: packageInfo.title,
        ...(props.productData.orderId ? { orderId: props.productData.orderId } : {})
      }), '创建订单')
    } else {
      const iccid = props.productData.iccid || props.productData.esimPackage?.sims?.[0]?.iccid
      if (!iccid) throw checkoutFailure('TOPUP_ICCID_MISSING', '充值订单缺少 eSIM 的 ICCID，请返回重新选择')
      response = await awaitCheckoutStep(createTopupOrder({
        userId: userInfo.id, packageId, iccid, description: packageInfo.title,
        ...(props.productData.orderId ? { topupId: props.productData.orderId } : {})
      }), '创建充值订单')
    }
    const order = unwrapCheckoutResponse(response, '创建订单失败：后台未返回有效订单数据')
    if (!order.id) throw checkoutFailure('ORDER_ID_MISSING', '后台回应缺少订单 ID，无法开始付款。请先检查订单列表，不要重复购买。')
    if (!Number.isFinite(Number(order.price)) || Number(order.price) <= 0) {
      throw checkoutFailure('ORDER_AMOUNT_INVALID', '后台返回的订单金额无效，请先检查订单状态')
    }
    await handlePayment(order.id, userInfo, packageType, packageId, packageInfo.title, order.price)
  } catch (error) {
    capturePaymentError(error)
  } finally {
    submitting.value = false
    if (!showError.value && !showOrderCompleted.value) {
      paymentStageText.value = '付款未完成，请查看提示后再继续'
    }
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
  if (selectedPayment.value.method === 'applepay') {
    setPaymentStage('APPLE_PAYMENT', '正在打开 Apple 支付')
    await handleApplePayment(orderId, userInfo, type, packageId, description, price)
  } else if (selectedPayment.value.method === 'saved-card') {
    await handleSavedCardPayment(orderId, userInfo, type, packageId, description)
  } else if (['temp-payment', 'card-input'].includes(selectedPayment.value.method)) {
    await handleStripePayment(orderId, userInfo, type, packageId, description, price)
  } else {
    throw checkoutFailure('UNSUPPORTED_PAYMENT_METHOD', `不支持的付款方式：${selectedPayment.value.method}`)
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
    capturePaymentError(error)
    return
    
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

// Saved-card payments retain the existing backend flow, with explicit diagnostics.
async function handleSavedCardPayment(orderId, userInfo, type) {
  setPaymentStage('SAVED_CARD_PAYMENT', '正在处理已保存银行卡付款')
  const response = await awaitCheckoutStep(payWithSavedCard(selectedPayment.value.id, orderId, type), '已保存银行卡付款')
  const result = unwrapCheckoutResponse(response, '已保存银行卡付款失败')
  if (!result.fulfillResult) throw checkoutFailure('FULFILL_RESULT_MISSING', '后台未返回履约结果，请先检查订单状态')
  setPaymentStage('FULFILL_ORDER', '正在更新订单信息')
  await handlePaymentSuccess(result.fulfillResult, userInfo, type)
}

// Backend-generated keys/client secrets only; never expose them in diagnostics.
async function handleStripePayment(orderId, userInfo, type, packageId, description, price) {
  setPaymentStage('CREATE_PAYMENT_INTENT', '订单已创建，正在获取 Stripe 付款配置')
  await new Promise(resolve => setTimeout(resolve, 50))
  const response = await awaitCheckoutStep(createPaymentOrder({
    amount: Number(price), currency: 'USD', description, userId: userInfo.id,
    ...(selectedPayment.value.id ? { bankCardId: selectedPayment.value.id } : {}),
    metadata: { order_id: orderId, package_id: packageId, type }
  }), '获取 Stripe 付款配置')
  const data = unwrapCheckoutResponse(response, '后台未返回 Stripe 付款配置')
  const paymentIntentClientSecret = data.paymentIntent || data.paymentIntentClientSecret || ''
  const publishableKey = data.publishKey || data.publishableKey || ''
  if (!String(publishableKey).startsWith('pk_')) throw checkoutFailure('STRIPE_KEY_MISSING', '后台未返回有效的 Stripe publishable key（publishKey/publishableKey）')
  if (!String(paymentIntentClientSecret).startsWith('pi_') || !String(paymentIntentClientSecret).includes('_secret_')) {
    throw checkoutFailure('STRIPE_CLIENT_SECRET_MISSING', '后台未返回有效的 PaymentIntent client secret（paymentIntent/paymentIntentClientSecret）')
  }
  const paymentIntentId = String(paymentIntentClientSecret).split('_secret_')[0]
  setPaymentStage('OPEN_PAYMENT_SHEET', '正在打开 Stripe 付款界面；关闭或失败会显示具体信息')
  let paymentResult
  if (isNativeStripePaymentAvailable()) {
    paymentResult = await presentNativeStripePayment({
      requestId: `stripe-${orderId}-${Date.now()}`,
      publishableKey, paymentIntentClientSecret,
      merchantDisplayName: data.merchantName || 'JoyeSIM',
      onProgress: setPaymentStage
    })
  } else if (typeof plus !== 'undefined') {
    paymentResult = await requestStripePayment({
      customer: data.customer || '', ephemeralKey: data.ephemeralKey || '',
      paymentIntent: paymentIntentClientSecret, publishKey: publishableKey,
      merchantName: data.merchantName || 'JoyeSIM', isAllowDelay: false
    })
  } else {
    throw checkoutFailure('BRIDGE_UNAVAILABLE', 'Android 原生 Stripe 接口不可用，无法打开付款界面')
  }
  if (!paymentResult?.success) throw checkoutFailure(paymentResult?.canceled ? 'PAYMENT_CANCELED' : 'PAYMENT_SHEET_FAILED', paymentResult?.message || 'Stripe 付款界面未能完成付款')
  setPaymentStage('VERIFY_PAYMENT', 'Stripe 已完成付款，正在由后台验证并履约')
  await new Promise(resolve => setTimeout(resolve, 50))
  const verified = await awaitCheckoutStep(verifyMergedOrder(paymentIntentId, orderId, type), '验证付款并履约')
  const result = unwrapCheckoutResponse(verified, '付款验证失败，请先检查订单状态，不要重复付款')
  setPaymentStage('FULFILL_ORDER', '正在更新订单信息')
  await handlePaymentSuccess(result, userInfo, type)
}

// Only for other native UniApp builds. H5 never silently falls into this path.
function requestStripePayment(orderInfo) {
  return awaitCheckoutStep(new Promise((resolve, reject) => {
    if (typeof uni.requestPayment !== 'function') {
      reject(checkoutFailure('PROVIDER_UNAVAILABLE', '当前环境没有 UniApp 原生付款能力'))
      return
    }
    uni.requestPayment({
      provider: 'stripe', orderInfo,
      success: () => resolve({ success: true }),
      fail: (error) => reject(checkoutFailure(error.code || 'PROVIDER_FAILED', error.errMsg || getPaymentErrorMessage(error)))
    })
  }), '等待付款结果', 10 * 60 * 1000)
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
    setPaymentStage('COMPLETED', '付款与履约已完成')
    showOrderCompleted.value = true

    // 触发订单完成事件（可选，用于父组件监听）
    emit('order-completed', {
      product: props.productData,
      payment: selectedPayment.value,
      orderData: resultData
    })
  } catch (error) {
    console.error('处理支付成功逻辑失败:', error)
    capturePaymentError(error)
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
  bottom: calc(var(--joyesim-tabbar-height, 60px) + env(safe-area-inset-bottom, 0px));
  width: 100vw;
  height: auto;
  background: rgba(0, 0, 0, 0.35);
  z-index: 20000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.secure-checkout-full {
  width: 100vw;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  position: relative;
  max-width: 100vw;
  margin: 0;
  padding-top: env(safe-area-inset-top, 0px);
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
  flex: 1 1 0;
  min-height: 0;
  height: 0;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 0 1rem 1rem;
  overscroll-behavior: contain;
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
  flex-shrink: 0;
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
  position: relative;
  flex-shrink: 0;
  box-sizing: border-box;
  gap: 0.75rem;
}

.amount-section {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  min-width: 0;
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
  padding: 0.5rem 1rem;
  margin: 0;
  line-height: 1.4;
  min-height: 44px;
  flex-shrink: 0;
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
  .checkout-content {
    -webkit-overflow-scrolling: touch;
  }
}

.checkout-diagnostic-status {
  flex-shrink: 0;
  padding: 4px 12px;
  background: #eee8f5;
  color: #514063;
  font-size: 11px;
  line-height: 1.4;
  word-break: break-word;
  text { display: block; }
}

.checkout-error-mask {
  position: absolute;
  inset: 0;
  z-index: 2147483647;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  box-sizing: border-box;
}

.checkout-error-dialog {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 460px;
  max-height: 90%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.checkout-error-title {
  display: block;
  flex-shrink: 0;
  padding: 16px;
  background: #ffebee;
  color: #b71c1c;
  font-size: 18px;
  font-weight: 600;
}

.checkout-error-content {
  padding: 16px;
  min-height: 0;
  overflow-y: auto;
}

.checkout-error-message {
  display: block;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: #333;
  font: 13px/1.65 monospace;
}

.checkout-error-close {
  flex-shrink: 0;
  margin: 0 16px 16px;
  color: white;
  background: #764ba2;
  border-radius: 8px;
}
</style>
