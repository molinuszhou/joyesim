import { onNativeEvent } from './native-events.js'
import { checkoutFailure, safeCheckoutMessage } from './checkout-diagnostics.js'

const nativePaymentBridge = () => typeof window === 'undefined' ? null : window.JoyePayment || null

export const isNativeStripePaymentAvailable = () => {
  const bridge = nativePaymentBridge()
  return Boolean(bridge && typeof bridge.presentPaymentSheet === 'function')
}

/** Card data never enters the WebView. Acceptance is not proof that the sheet is visible. */
export const presentNativeStripePayment = ({
  requestId,
  publishableKey,
  paymentIntentClientSecret,
  merchantDisplayName = 'JoyeSIM',
  onProgress = () => {}
}) => new Promise((resolve, reject) => {
  const bridge = nativePaymentBridge()
  if (!bridge?.presentPaymentSheet) {
    reject(checkoutFailure('BRIDGE_UNAVAILABLE', 'Android 原生 Stripe 付款接口不可用'))
    return
  }
  let settled = false
  let waitTimer
  let sessionTimer
  let unsubscribe = () => {}
  const cleanup = () => {
    settled = true
    clearTimeout(waitTimer)
    clearTimeout(sessionTimer)
    unsubscribe()
  }
  unsubscribe = onNativeEvent((event) => {
    if (event?.type !== 'stripe_payment' || event?.requestId !== requestId) return
    cleanup()
    if (event.status === 'completed') resolve({ success: true })
    else if (event.status === 'canceled') resolve({ success: false, canceled: true, message: '用户已取消付款' })
    else resolve({ success: false, message: safeCheckoutMessage(event.message || '原生 Stripe 付款失败') })
  })
  sessionTimer = setTimeout(() => {
    cleanup()
    reject(checkoutFailure('PAYMENT_RESULT_TIMEOUT', '未收到原生付款结果，订单状态尚未确认。请先检查订单，不要重复付款。'))
  }, 10 * 60 * 1000)
  try {
    const accepted = JSON.parse(bridge.presentPaymentSheet(JSON.stringify({
      requestId, publishableKey, paymentIntentClientSecret, merchantDisplayName
    })))
    if (!accepted?.accepted) {
      cleanup()
      reject(checkoutFailure('NATIVE_PRESENT_REJECTED', accepted?.message || '原生接口拒绝打开付款界面'))
      return
    }
    if (!settled) {
      onProgress('BRIDGE_ACCEPTED', '原生接口已接受打开请求，正在等待 Stripe 付款结果')
      waitTimer = setTimeout(() => {
        onProgress('WAIT_NATIVE_RESULT', '仍在等待原生付款结果；若未看到付款界面，请截图此状态。请勿重复购买。')
      }, 30000)
    }
  } catch (error) {
    cleanup()
    reject(checkoutFailure(error?.code || 'NATIVE_BRIDGE_ERROR', error?.message || '原生付款接口调用失败'))
  }
})
