// utils/apiErrorCodes.js

const API_ERROR_CODES = {
    11: {
      'en': 'Insufficient Airalo Credit: {additional}',
      'zh-CN': 'Airalo余额不足：{additional}',
      'zh-TW': 'Airalo餘額不足：{additional}'
    },
    13: {
      'en': 'The requested operator is currently undergoing maintenance. Please try again later.',
      'zh-CN': '所请求的运营商正在维护中，请稍后再试。',
      'zh-TW': '所請求的運營商正在維護中，請稍後再試。'
    },
    14: {
      'en': 'Invalid checksum: {additional}',
      'zh-CN': '校验和无效：{additional}',
      'zh-TW': '校驗和無效：{additional}'
    },
    23: {
      'en': 'The requested top-up has been disabled by the operator. {additional}',
      'zh-CN': '所请求的充值已被运营商禁用。{additional}',
      'zh-TW': '所請求的充值已被運營商禁用。{additional}'
    },
    33: {
      'en': 'Insufficient stock of eSIMs remaining: {additional}. Please try your request again later.',
      'zh-CN': 'eSIM库存不足：{additional}。请稍后重试。',
      'zh-TW': 'eSIM庫存不足：{additional}。請稍後重試。'
    },
    34: {
      'en': 'The requested eSIM package is invalid or it is currently out of stock. Please try again later.',
      'zh-CN': '所请求的eSIM套餐无效或已售罄，请稍后再试。',
      'zh-TW': '所請求的eSIM套餐無效或已售罄，請稍後再試。'
    },
    43: {
      'en': 'Bad request. {additional} Please check your input and try again.',
      'zh-CN': '请求错误。{additional} 请检查输入后重试。',
      'zh-TW': '請求錯誤。{additional} 請檢查輸入後重試。'
    },
    53: {
      'en': 'Something unexpected happened. We\'re working to resolve the issue. Please try again later.',
      'zh-CN': '发生未知错误，我们正在修复，请稍后再试。',
      'zh-TW': '發生未知錯誤，我們正在修復，請稍後再試。'
    },
    429: {
      'en': 'Too Many Attempts (rate limit)',
      'zh-CN': '请求过于频繁（超出速率限制）',
      'zh-TW': '請求過於頻繁（超出速率限制）'
    },
    500: {
      'en': 'Internal Server Error',
      'zh-CN': '服务器内部错误',
      'zh-TW': '伺服器內部錯誤'
    },
    502: {
      'en': 'Bad Gateway',
      'zh-CN': '网关错误',
      'zh-TW': '閘道器錯誤'
    },
    503: {
      'en': 'Service Unavailable',
      'zh-CN': '服务不可用',
      'zh-TW': '服務不可用'
    },
    504: {
      'en': 'Gateway Timeout',
      'zh-CN': '网关超时',
      'zh-TW': '閘道器逾時'
    }
  };
  
  function getErrorMessage(code, lang = 'en', additional = '') {
    const entry = API_ERROR_CODES[code];
    if (!entry) return '';
    let msg = entry[lang] || entry['en'];
    return msg.replace('{additional}', additional);
  }
  
  module.exports = {
    API_ERROR_CODES,
    getErrorMessage
  };