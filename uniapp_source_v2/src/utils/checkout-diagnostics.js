import { ref, onMounted, onUnmounted } from 'vue'

// Visible in the checkout UI so device screenshots identify the bundled H5 revision.
export const CHECKOUT_DIAGNOSTIC_BUILD = 'CHECKOUT-20261203-2'

export const safeCheckoutMessage = (value) => String(value || '未知错误')
  .replace(/(?:pi|seti)_[\w]+_secret_[\w]+/g, '[已隐藏支付凭据]')
  .replace(/\b(?:pk|sk)_(?:test|live)_[\w]+/g, '[已隐藏密钥]')
  .replace(/\bBearer\s+\S+/gi, 'Bearer [已隐藏]')
  .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[已隐藏登录凭据]')
  .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[已隐藏邮箱]')
  .replace(/\b(?:\d[ -]?){13,19}\b/g, '[已隐藏卡号]')
  .slice(0, 1200)

export const checkoutFailure = (code, message) => {
  const error = new Error(safeCheckoutMessage(message))
  error.code = code
  return error
}

export const unwrapCheckoutResponse = (response, fallback) => {
  let value = response
  for (let depth = 0; depth < 4; depth += 1) {
    if (!value || typeof value !== 'object') throw checkoutFailure('INVALID_RESPONSE', fallback)
    if (value.success === false) {
      const code = value.code || (value.statusCode ? `HTTP_${value.statusCode}` : 'API_REJECTED')
      throw checkoutFailure(code, [value.message || fallback, value.detail].filter(Boolean).join('\n'))
    }
    if (value.data && typeof value.data === 'object') value = value.data
    else return value
  }
  throw checkoutFailure('INVALID_RESPONSE', fallback)
}

/** Never retries a mutating request. A timeout means its server outcome is unknown. */
export const awaitCheckoutStep = (promise, label, timeoutMs = 30000) => {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(checkoutFailure(
      'REQUEST_TIMEOUT',
      `${label}超时。请求可能已到达后台，请先在个人资料的订单中确认状态，不要重复购买。`
    )), timeoutMs)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

/** Measure the actual H5 navigation bar, including any device safe-area padding. */
export const useCheckoutBottomInset = () => {
  const bottomInset = ref('calc(var(--joyesim-tabbar-height, 60px) + env(safe-area-inset-bottom, 0px))')
  let observer
  let frame
  const measure = () => {
    if (typeof document === 'undefined') return
    // UniApp's <uni-tabbar> shell can sit at bottom:-60px. Its fixed inner
    // .uni-tabbar is the visible element and may be taller because of labels/padding.
    const tabbar = document.querySelector('.uni-tabbar') || document.querySelector('uni-tabbar')
    const rect = tabbar?.getBoundingClientRect()
    if (rect && rect.height > 0 && rect.top < window.innerHeight) {
      bottomInset.value = `${Math.max(0, window.innerHeight - rect.top)}px`
    }
  }
  const update = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }
  onMounted(() => {
    if (typeof window === 'undefined') return
    measure()
    window.addEventListener('resize', update)
    window.visualViewport?.addEventListener('resize', update)
    const tabbar = document.querySelector('.uni-tabbar') || document.querySelector('uni-tabbar')
    if (tabbar && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update)
      observer.observe(tabbar)
    }
  })
  onUnmounted(() => {
    if (typeof window === 'undefined') return
    cancelAnimationFrame(frame)
    observer?.disconnect()
    window.removeEventListener('resize', update)
    window.visualViewport?.removeEventListener('resize', update)
  })
  return bottomInset
}
