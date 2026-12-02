const eventListeners = new Set()
let nativeEventReady = false

const nativeBridge = () => {
  if (typeof window === 'undefined') return null
  return window.JoyeESIM || null
}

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

export const getNativeEsimCapabilities = () => {
  const bridge = nativeBridge()
  if (!bridge?.getCapabilities) {
    return {
      platform: 'web',
      removableEuicc: false,
      usbCcid: false,
      embeddedEuiccDirectDownload: false,
      activationCodeQrFallback: true
    }
  }

  try {
    return JSON.parse(bridge.getCapabilities())
  } catch (_) {
    return { platform: 'android', removableEuicc: false, usbCcid: false }
  }
}

export const isNativeProvisioningAvailable = () => {
  const capabilities = getNativeEsimCapabilities()
  return capabilities.platform === 'android' && capabilities.removableEuicc === true
}

export const startNativeRemovableProvisioning = ({ activationCode, confirmationCode, imei }) => {
  const bridge = nativeBridge()
  if (!bridge?.startRemovableProvisioning) {
    throw new Error('Native removable eSIM provisioning is unavailable')
  }
  ensureNativeEventHandler()
  return bridge.startRemovableProvisioning(activationCode || '', confirmationCode || '', imei || '')
}

export const startNativeUsbCcidProvisioning = ({ activationCode, confirmationCode, imei }) => {
  const bridge = nativeBridge()
  if (!bridge?.startUsbCcidProvisioning) {
    throw new Error('Native USB CCID provisioning is unavailable')
  }
  ensureNativeEventHandler()
  return bridge.startUsbCcidProvisioning(activationCode || '', confirmationCode || '', imei || '')
}

export const onNativeEsimEvent = (listener) => {
  ensureNativeEventHandler()
  eventListeners.add(listener)
  return () => eventListeners.delete(listener)
}
