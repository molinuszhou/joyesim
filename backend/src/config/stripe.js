/**
 * Stripe配置文件
 * 配置Stripe SDK和支付相关设置
 */

// Stripe配置常量
// sandbox
// const STRIPE_SECRET_KEY = 'sk_test_51SAqrtApbaZBGGZvcDLp26EYOvlJsA8LU8xMPNB9k0n0lUEYxHr3gCDuVIrpqduwqRhRkWHiNkl3MuDpZ57QB4fJ004nD9rJmQ';
// const STRIPE_PUBLISHABLE_KEY = 'pk_test_51SAqrtApbaZBGGZvQYhISvohQTZmt5dLre77tbvHwoFo8XLCYKMULw9BELARc1GJJ4i6JjzqwkzfLYuEf09jxvy4002Wnxl35L';
// const STRIPE_WEBHOOK_SECRET = 'whsec_CbCP8K8hX5CZaGBa6Hesr9EyaiMKT2hQ';
// production
// Production Stripe secret intentionally omitted; inject via STRIPE_SECRET_KEY or secret manager.
// const STRIPE_PUBLISHABLE_KEY = 'pk_live_51SAqrXAECJCgUHww1alPL5cdPRZBvymAaZdXgsRdXaXzn5uH7BF0fvhHxGzz7p73sM0YF7i4fFlcDgXMdojWtOW500mipz4BXI';
// const STRIPE_WEBHOOK_SECRET = 'whsec_snF3qItwzBt0ez2x9njxIzcm2pTZ7chf';

const { STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET } = require('./constant');
const ENCRYPTION_KEY = 'esim-payment-encryption-key-2025';

const stripe = require('stripe')(STRIPE_SECRET_KEY);
const { getLogger } = require('./logger');
const logger = getLogger('stripe');

// Stripe配置常量
const STRIPE_CONFIG = {
  // 支持的国家/地区
  supportedCountries: ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'JP', 'SG', 'HK'],
  
  // 支持的货币
  supportedCurrencies: ['USD', 'CAD', 'GBP', 'AUD', 'EUR', 'JPY', 'SGD', 'HKD'],
  
  // 默认货币
  defaultCurrency: 'USD',
  
  // 支付方式
  paymentMethods: {
    card: 'card'
  },
  
  // 支付状态
  paymentStatus: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    SUCCEEDED: 'succeeded',
    FAILED: 'failed',
    CANCELED: 'canceled'
  },
  
  // 支付意图状态
  paymentIntentStatus: {
    REQUIRES_PAYMENT_METHOD: 'requires_payment_method',
    REQUIRES_CONFIRMATION: 'requires_confirmation',
    REQUIRES_ACTION: 'requires_action',
    PROCESSING: 'processing',
    REQUIRES_CAPTURE: 'requires_capture',
    CANCELED: 'canceled',
    SUCCEEDED: 'succeeded'
  },
  
  // 客户元数据
  customerMetadata: {
    platform: 'esim-backend',
    version: '1.0.0'
  }
};

/**
 * 验证Stripe配置
 */
function validateStripeConfig() {
  if (!STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is required');
  }
  
  if (!STRIPE_PUBLISHABLE_KEY) {
    logger.warn('STRIPE_PUBLISHABLE_KEY is not set');
  }
  
  return true;
}

/**
 * 初始化Stripe配置
 */
function initializeStripe() {
  try {
    validateStripeConfig();
    logger.info('Stripe configuration validated successfully');
    return stripe;
  } catch (error) {
    logger.error('Stripe configuration validation failed:', error.message);
    throw error;
  }
}

/**
 * 格式化金额（转换为分）
 * @param {number} amount - 金额
 * @returns {number} 转换后的金额（分）
 */
function formatAmount(amount) {
  return Math.round(amount * 100);
}

/**
 * 格式化金额（转换为元）
 * @param {number} amountInCents - 金额（分）
 * @returns {number} 转换后的金额（元）
 */
function formatAmountFromCents(amountInCents) {
  return amountInCents / 100;
}

/**
 * 验证货币代码
 * @param {string} currency - 货币代码
 * @returns {boolean} 是否有效
 */
function isValidCurrency(currency) {
  return STRIPE_CONFIG.supportedCurrencies.includes(currency.toUpperCase());
}

/**
 * 验证国家代码
 * @param {string} country - 国家代码
 * @returns {boolean} 是否有效
 */
function isValidCountry(country) {
  return STRIPE_CONFIG.supportedCountries.includes(country.toUpperCase());
}

/**
 * 获取卡片品牌
 * @param {string} cardNumber - 卡号
 * @returns {string} 卡片品牌
 */
function getCardBrand(cardNumber) {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  // 银联卡号以62开头
  if (cleanNumber.startsWith('4')) {
    return 'Visa';
  } else if (cleanNumber.startsWith('5') || cleanNumber.startsWith('2')) {
    return 'Mastercard';
  } else if (cleanNumber.startsWith('3')) {
    if(cleanNumber.startsWith('35')) {
      return 'JCB';
    }else{
      return 'American Express';
    }
    
  } else if (cleanNumber.startsWith('6')) {
    if (cleanNumber.startsWith('62')) {
      return 'UnionPay';
    }else{
      return 'Discover';
    }
  } else {
    return 'Unknown';
  }
}

/**
 * 验证卡号格式
 * @param {string} cardNumber - 卡号
 * @returns {boolean} 是否有效
 */
function isValidCardNumber(cardNumber) {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  return cleanNumber.length >= 13 && cleanNumber.length <= 19;
}

/**
 * 验证CVV格式
 * @param {string} cvv - CVV
 * @returns {boolean} 是否有效
 */
function isValidCVV(cvv) {
  return /^\d{3,4}$/.test(cvv);
}

/**
 * 验证有效期格式
 * @param {string} month - 月份
 * @param {string} year - 年份
 * @returns {boolean} 是否有效
 */
function isValidExpiryDate(month, year) {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;
  
  let expiryYear = parseInt(year);
  const expiryMonth = parseInt(month);
  
  // 如果年份是两位数，自动补充前两位
  if (expiryYear < 100) {
    const currentCentury = Math.floor(currentYear / 100) * 100;
    expiryYear = currentCentury + expiryYear;
    
    // 如果补充后的年份小于当前年份，则认为是下一个世纪
    if (expiryYear < currentYear) {
      expiryYear += 100;
    }
  }
  
  if (expiryYear < currentYear) {
    return false;
  }
  
  if (expiryYear === currentYear && expiryMonth < currentMonth) {
    return false;
  }
  
  return expiryMonth >= 1 && expiryMonth <= 12;
}

module.exports = {
  stripe: initializeStripe(),
  STRIPE_CONFIG,
  STRIPE_SECRET_KEY,
  STRIPE_PUBLISHABLE_KEY,
  STRIPE_WEBHOOK_SECRET,
  ENCRYPTION_KEY,
  validateStripeConfig,
  initializeStripe,
  formatAmount,
  formatAmountFromCents,
  isValidCurrency,
  isValidCountry,
  getCardBrand,
  isValidCardNumber,
  isValidCVV,
  isValidExpiryDate
};
