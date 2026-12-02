import { onNativeEsimEvent } from './native-esim.js'

const nativePaymentBridge = () => {
  if (typeof window === 'undefined') return null
  return window.JoyePayment || null
}

export const isNativeStripePaymentAvailable = () => {
  const bridge = nativePaymentBridge()
  return Boolean(bridge && typeof bridge.presentPaymentSheet === 'function')
}

/**
 * Opens the native Stripe PaymentSheet. The backend supplies a publishable key and a
 * single-use PaymentIntent client secret; no card data or Stripe secret key crosses the WebView.
 */
export const presentNativeStripePayment = ({
  requestId,
  publishableKey,
  paymentIntentClientSecret,
  merchantDisplayName = 'JoyeSIM'
}) => new Promise((resolve, reject) => {
  const bridge = nativePaymentBridge()
  if (!bridge?.presentPaymentSheet) {
    reject(new Error('Native secure payment is unavailable on this device'))
    return
  }

  const timer = setTimeout(() => {
    unsubscribe()
    reject(new Error('Secure payment session timed out'))
  }, 10 * 60 * 1000)

  const unsubscribe = onNativeEsimEvent((event) => {
    if (event?.type !== 'stripe_payment' || event?.requestId !== requestId) return
    clearTimeout(timer)
    unsubscribe()

    if (event.status === 'completed') {
      resolve({ success: true })
    } else if (event.status === 'canceled') {
      resolve({ success: false, canceled: true, message: 'Payment canceled' })
    } else {
      resolve({ success: false, message: event.message || 'Secure payment failed' })
    }
  })

  try {
    const accepted = JSON.parse(bridge.presentPaymentSheet(JSON.stringify({
      requestId,
      publishableKey,
      paymentIntentClientSecret,
      merchantDisplayName
    })))
    if (!accepted?.accepted) {
      clearTimeout(timer)
      unsubscribe()
      reject(new Error(accepted?.message || 'Unable to start secure payment'))
    }
  } catch (error) {
    clearTimeout(timer)
    unsubscribe()
    reject(error)
  }
})
