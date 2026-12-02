// 当前环境

const processEnv = 'development';
// const processEnv = 'production';

// other.js 使用
const BASE_URL = processEnv === 'development' ? 'http://localhost:3000' : 'http://3.140.116.218:3000';
const APPLE_CLIENT_ID = processEnv === 'development' ?  'com.joyelleasia.esimdev' : 'com.joyelleasia.esim';

// airalo.js 使用
// const AIRALO_CLIENT_ID = processEnv === 'development' ?  "42f22bbe5d3ec274ea5fe3be8830479e" : "18312018e91d21bfb8ea49ea40eb4937";
// const AIRALO_CLIENT_SECRET = processEnv === 'development' ?  "OJGNOlMKeRyemeXKSN5dpTU3Io5pWev4g0eDcnvB" : "ruZG1yK7QNPzLCY35tCHhGEkcV9O783Nm7F5vNkE";
const AIRALO_CLIENT_ID = "42f22bbe5d3ec274ea5fe3be8830479e";
const AIRALO_CLIENT_SECRET = "OJGNOlMKeRyemeXKSN5dpTU3Io5pWev4g0eDcnvB";

// database.js使用
const DB_CONFIG = processEnv === 'development' ? {
    // host: 'localhost',
    // port: 3306,
    // user: 'root',
    // password: '123456',
    host: "3.140.116.218",
    port: 3306,
    user: 'joyelle',
    password: 'QazWsx12#',
} : {
    host: processEnv === 'development' ? "3.140.116.218" : "localhost",
    port: 3306,
    user: 'joyelle',
    password: 'QazWsx12#',
}

// email.js使用 企业微信邮箱
const WECOM_SMTP_USER = "noname@joyelleasia.com";
// 企业微信邮箱授权码
const WECOM_SMTP_PASS = "eemG9dqZDjwohmVe";

// redis.js使用
const REDIS_CONFIG = {
    socket: {
        host: processEnv === 'development' ? "3.140.116.218" : "localhost",
        port: 3001,
        reconnectStrategy: (retries) => {
            if (retries > 10) {
                // 重连次数过多，停止重连
                return new Error('Redis重连失败');
            }
            // 指数退避：100ms, 200ms, 400ms, 800ms, 1600ms, 3200ms, 5000ms...
            const delay = Math.min(100 * Math.pow(2, retries), 5000);
            return delay;
        }
    },
    password: 'QazWsx12#'
};
// stripe.js使用
// sandbox
const STRIPE_SECRET_KEY = 'sk_test_51SAqrtApbaZBGGZvcDLp26EYOvlJsA8LU8xMPNB9k0n0lUEYxHr3gCDuVIrpqduwqRhRkWHiNkl3MuDpZ57QB4fJ004nD9rJmQ';
const STRIPE_PUBLISHABLE_KEY = 'pk_test_51SAqrtApbaZBGGZvQYhISvohQTZmt5dLre77tbvHwoFo8XLCYKMULw9BELARc1GJJ4i6JjzqwkzfLYuEf09jxvy4002Wnxl35L';
const STRIPE_WEBHOOK_SECRET = 'whsec_CbCP8K8hX5CZaGBa6Hesr9EyaiMKT2hQ';
// production
// Production Stripe secret intentionally omitted; inject via STRIPE_SECRET_KEY or secret manager.
// const STRIPE_PUBLISHABLE_KEY = 'pk_live_51SAqrXAECJCgUHww1alPL5cdPRZBvymAaZdXgsRdXaXzn5uH7BF0fvhHxGzz7p73sM0YF7i4fFlcDgXMdojWtOW500mipz4BXI';
// const STRIPE_WEBHOOK_SECRET = 'whsec_snF3qItwzBt0ez2x9njxIzcm2pTZ7chf';

module.exports = {
    processEnv,
    BASE_URL,
    APPLE_CLIENT_ID,
    AIRALO_CLIENT_ID,
    AIRALO_CLIENT_SECRET,
    DB_CONFIG,
    WECOM_SMTP_USER,
    WECOM_SMTP_PASS,
    REDIS_CONFIG,
    STRIPE_SECRET_KEY,
    STRIPE_PUBLISHABLE_KEY,
    STRIPE_WEBHOOK_SECRET
};