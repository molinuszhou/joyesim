// axios工具类 - 统一处理HTTP请求
import { getToken, logout } from './auth.js'
import { getLocale, t } from '../utils/i18n.js'
import { safeCheckoutMessage } from '../utils/checkout-diagnostics.js'

// 基础配置
const BASE_URL = 'https://www.joyelleasia.com/api'
const TIMEOUT = 30000
const INSECURE_MEDIA_ORIGIN = 'http://18.138.219.171:3000/'
const SECURE_MEDIA_ORIGIN = 'https://www.joyelleasia.com/'

// Android WebView blocks HTTP images inside the HTTPS app-assets page. The public
// JoyeSIM host serves these same media paths over HTTPS, so normalize only this
// known backend media origin without relaxing mixed-content security.
const normalizeMediaUrls = (value) => {
  if (typeof value === 'string') {
    return value.startsWith(INSECURE_MEDIA_ORIGIN)
      ? `${SECURE_MEDIA_ORIGIN}${value.slice(INSECURE_MEDIA_ORIGIN.length)}`
      : value
  }
  if (Array.isArray(value)) return value.map(normalizeMediaUrls)
  if (value && typeof value === 'object') {
    return Object.keys(value).reduce((normalized, key) => {
      normalized[key] = normalizeMediaUrls(value[key])
      return normalized
    }, {})
  }
  return value
}

const NO_TOKEN_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/wechat-login',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/users/login',
  '/users/register',
  '/users/send-verification-code',
  '/users/send-reset-password-code',
  '/users/verify-code',
  '/users/reset-password'
]

const needToken = (url) => !NO_TOKEN_PATHS.some(path => url.includes(path))

const getHeaders = (url, customHeaders = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    'Accept-Language': getLocale(),
    ...customHeaders
  }
  if (needToken(url)) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  return headers
}

// Android AssetLoader pages use the constrained OkHttp bridge. It bypasses the real-device
// WebView Fetch transport failure while allowing non-Android environments to keep normal HTTPS.
const ENABLE_NATIVE_API_BRIDGE = true
const nativeApiBridge = () => {
  if (!ENABLE_NATIVE_API_BRIDGE || typeof window === 'undefined') return null
  const bridge = window.JoyeApi
  return bridge && typeof bridge.request === 'function' ? bridge : null
}

const queryStringFor = (params = {}) => Object.keys(params)
  .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
  .join('&')

/**
 * Calls the Android-only bridge if it is available. The bridge is allow-listed to the JoyeSIM
 * production API and is used only because WebView asset origins can be rejected by API CORS rules.
 */
const nativeRequest = (method, path, body, headers) => {
  const bridge = nativeApiBridge()
  if (!bridge) return null

  try {
    const raw = bridge.request(JSON.stringify({
      method,
      path,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    }))
    const result = JSON.parse(raw)
    if (!result.ok) throw { errMsg: result.message || 'native network request failed' }

    let data = {}
    if (result.body) {
      try {
        data = JSON.parse(result.body)
      } catch (_) {
        data = { message: result.body }
      }
    }
    return { statusCode: result.statusCode, data }
  } catch (error) {
    const message = error && error.errMsg ? error.errMsg : (error && error.message ? error.message : 'native network request failed')
    throw error && error.errMsg ? error : { errMsg: message }
  }
}

const isAndroidAssetHost = () => typeof window !== 'undefined' && window.location && window.location.hostname === 'appassets.androidplatform.net'

const showApiDiagnostic = (title, detail) => {
  if (!isAndroidAssetHost() || typeof document === 'undefined') return
  // Checkout owns a visible modal; an old fixed API panel must not cover its button.
  if (document.querySelector('.secure-checkout-mask')) return
  const id = 'joyesim-api-diagnostic'
  let panel = document.getElementById(id)
  if (!panel) {
    panel = document.createElement('pre')
    panel.id = id
    panel.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647;max-height:42vh;overflow:auto;margin:0;padding:12px;border-radius:10px;background:#3b1f4f;color:#fff;font:12px/1.45 monospace;white-space:pre-wrap;box-shadow:0 4px 16px rgba(0,0,0,.3)'
    document.body.appendChild(panel)
  }
  panel.textContent = safeCheckoutMessage(`${title}\n${detail}`)
}

const browserFetchRequest = async (url, method, data, headers) => {
  const options = { method, headers: { ...headers } }
  if (data !== undefined && method !== 'GET' && method !== 'HEAD') options.body = JSON.stringify(data)
  const response = await fetch(url, options)
  const raw = await response.text()
  let payload = {}
  if (raw) {
    try { payload = JSON.parse(raw) } catch (_) { payload = { message: raw } }
  }
  return { statusCode: response.status, data: payload }
}

const handleResponse = (response) => {
  const { statusCode, data = {} } = response
  if (statusCode >= 200 && statusCode < 300) {
    return { success: true, data: normalizeMediaUrls(data), statusCode }
  }
  const backMsg = data && data.message
  switch (statusCode) {
    case 401:
      logout()
      return { success: false, message: backMsg || t('error.loginExpired'), statusCode }
    case 403:
      return { success: false, message: backMsg || t('error.insufficientPermissions'), statusCode }
    case 404:
      return { success: false, message: backMsg || t('error.resourceNotFound'), statusCode }
    case 500:
      return { success: false, message: backMsg || t('error.serverError'), statusCode }
    default:
      return { success: false, message: backMsg || t('error.requestFailed'), statusCode }
  }
}

const handleError = (error) => {
  const detail = safeCheckoutMessage(error?.errMsg || error?.message || error)
  const timedOut = /timeout|timed out|超时/i.test(detail)
  return {
    success: false,
    code: timedOut ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
    message: timedOut ? `${t('error.requestTimeout')}。结果未确认，请先检查订单，不要重复购买。` : t('error.networkError'),
    detail
  }
}

const request = async (method, url, data = undefined, headers = {}, params = undefined) => {
  const query = params ? queryStringFor(params) : ''
  const path = query ? `${url}?${query}` : url
  const fullUrl = `${BASE_URL}${path}`
  try {
    const requestHeaders = getHeaders(url, headers)
    const nativeResponse = nativeRequest(method, path, data, requestHeaders)
    const response = nativeResponse || (isAndroidAssetHost()
      ? await browserFetchRequest(fullUrl, method, data, requestHeaders)
      : await uni.request({
        url: fullUrl,
        method,
        ...(data === undefined ? {} : { data }),
        header: requestHeaders,
        timeout: TIMEOUT
      }))
    const result = handleResponse(response)
    if (!result.success) showApiDiagnostic(`API HTTP ${result.statusCode}`, `${method} ${fullUrl}\n${result.message || 'No response message'}`)
    return result
  } catch (error) {
    const errorText = error && (error.errMsg || error.message) ? (error.errMsg || error.message) : String(error)
    showApiDiagnostic('API request exception', `${method} ${fullUrl}\n${errorText}`)
    return handleError(error)
  }
}

export const get = (url, params = {}, headers = {}) => request('GET', url, undefined, headers, params)
export const post = (url, data = {}, headers = {}) => request('POST', url, data, headers)
export const put = (url, data = {}, headers = {}) => request('PUT', url, data, headers)
export const del = (url, data = {}, headers = {}) => request('DELETE', url, data, headers)
export const patch = (url, data = {}, headers = {}) => request('PATCH', url, data, headers)

// 上传与下载沿用 UniApp 原生能力；当前前端业务页面未将其用于首屏数据加载。
export const uploadFile = async (url, filePath, name = 'file', formData = {}, headers = {}) => {
  try {
    const response = await uni.uploadFile({
      url: `${BASE_URL}${url}`,
      filePath,
      name,
      formData,
      header: getHeaders(url, headers),
      timeout: TIMEOUT
    })
    let data
    try {
      data = JSON.parse(response.data)
    } catch (_) {
      data = response.data
    }
    return handleResponse({ statusCode: response.statusCode, data })
  } catch (error) {
    return handleError(error)
  }
}

export const downloadFile = async (url, filePath, headers = {}) => {
  try {
    const response = await uni.downloadFile({
      url: `${BASE_URL}${url}`,
      filePath,
      header: getHeaders(url, headers),
      timeout: TIMEOUT
    })
    return handleResponse(response)
  } catch (error) {
    return handleError(error)
  }
}

export default { get, post, put, delete: del, patch, uploadFile, downloadFile }
