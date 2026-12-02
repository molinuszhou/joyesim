const JWT_SECRET = "jollesim"
const { BASE_URL, APPLE_CLIENT_ID } = require('./constant');
module.exports = {
  JWT_SECRET,
  BASE_URL,
  // apple内购使用
  USE_SANDBOX: true,
  APPLE_PROD_URL: 'https://buy.itunes.apple.com/verifyReceipt',
  APPLE_SANDBOX_URL: 'https://sandbox.itunes.apple.com/verifyReceipt',
  SHARED_SECRET: 'eb90d71a5c2b473986b1761b4c972a22',
  // apple登录使用
  APPLE_CLIENT_ID
}