const eventListeners = new Set()

const handleNativeEvent = (payload) => {
  let event
  try {
    event = typeof payload === 'string' ? JSON.parse(payload) : payload
  } catch (_) {
    return
  }
  eventListeners.forEach((listener) => {
    try {
      listener(event)
    } catch (_) {
      // One unrelated listener must never prevent payment completion delivery.
    }
  })
}

export const onNativeEvent = (listener) => {
  if (typeof window !== 'undefined') {
    window.JoyeSIMNative = window.JoyeSIMNative || {}
    // Reattach if another script or older host replaced the global receiver.
    window.JoyeSIMNative.onNativeEvent = handleNativeEvent
  }
  eventListeners.add(listener)
  return () => eventListeners.delete(listener)
}
