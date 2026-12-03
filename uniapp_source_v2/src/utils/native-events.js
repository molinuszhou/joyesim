const eventListeners = new Set()
let nativeEventReady = false

const ensureNativeEventHandler = () => {
  if (typeof window === 'undefined' || nativeEventReady) return
  window.JoyeSIMNative = window.JoyeSIMNative || {}
  window.JoyeSIMNative.onNativeEvent = (payload) => {
    try {
      const event = typeof payload === 'string' ? JSON.parse(payload) : payload
      eventListeners.forEach((listener) => listener(event))
    } catch (_) {
      // Ignore malformed messages from an unavailable or older native host.
    }
  }
  nativeEventReady = true
}

export const onNativeEvent = (listener) => {
  ensureNativeEventHandler()
  eventListeners.add(listener)
  return () => eventListeners.delete(listener)
}
