const axios = require('axios');
const FormData = require('form-data');
const tokenManager = require('../src/services/TokenManager');

class HttpClient {
  /**
   * 处理401错误并自动刷新token重试
   * @private
   */
  static async _handleRequestWithRetry(requestFn, maxRetries = 1) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        // 检查是否是401错误
        const is401 = error?.response?.status === 401 || 
                     error?.status === 401 ||
                     (error?.message && error.message.includes('401'));
        
        if (is401 && attempt < maxRetries) {
          console.warn(`⚠️ 401 Unauthorized error detected, refreshing token and retrying...`);
          try {
            // 刷新token
            await tokenManager.refreshToken(true);
            // 继续重试
            continue;
          } catch (refreshError) {
            console.error('❌ Token refresh failed during 401 retry:', refreshError);
            throw error; // 抛出原始错误
          }
        }
        
        // 如果不是401错误，或者已达到最大重试次数，抛出错误
        throw error;
      }
    }
  }

  static async post(url, { headers = {}, json, formData, data, ...rest } = {}) {
    let body;
    let reqHeaders = { ...headers };

    if (formData) {
      // 构建 multipart/form-data
      const form = new FormData();
      for (const key in formData) {
        if (Array.isArray(formData[key])) {
          formData[key].forEach(item => form.append(`${key}[]`, item));
        } else {
          form.append(key, formData[key]);
        }
      }
      body = form;
      reqHeaders = { ...reqHeaders, ...form.getHeaders() };
    } else if (json) {
      // 发送 application/json
      body = json;
      reqHeaders['Content-Type'] = 'application/json';
    } else if (data) {
      // 发送 application/x-www-form-urlencoded
      body = new URLSearchParams(data).toString();
      reqHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
    }

    // 如果请求包含Authorization header且使用Bearer token，自动刷新token
    const hasBearerToken = reqHeaders.Authorization && reqHeaders.Authorization.startsWith('Bearer ');
    
    return this._handleRequestWithRetry(async () => {
      // 如果是Bearer token请求，确保使用最新的token
      if (hasBearerToken) {
        const token = await tokenManager.getToken();
        reqHeaders.Authorization = `Bearer ${token}`;
      }
      
      return axios.post(url, body, { headers: reqHeaders, ...rest });
    });
  }

  static async get(url, { headers = {}, params = {}, ...rest } = {}) {
    // 如果请求包含Authorization header且使用Bearer token，自动刷新token
    const hasBearerToken = headers.Authorization && headers.Authorization.startsWith('Bearer ');
    
    return this._handleRequestWithRetry(async () => {
      // 如果是Bearer token请求，确保使用最新的token
      if (hasBearerToken) {
        const token = await tokenManager.getToken();
        headers.Authorization = `Bearer ${token}`;
      }
      
      return axios.get(url, { headers, params, ...rest });
    });
  }
}

module.exports = HttpClient; 