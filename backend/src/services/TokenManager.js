const { getLogger } = require('../config/logger');

class TokenManager {
  constructor() {
    this.logger = getLogger('token');
    this.token = null;
    this.tokenExpiresAt = null;
    this.isRefreshing = false;
    this.refreshPromise = null;
    this.refreshBufferTime = 5 * 60 * 1000;
  }

  /**
   * 获取airalo实例（延迟导入，避免循环依赖）
   * @private
   * @returns {Object} airalo实例
   */
  _getAiralo() {
    // 延迟导入，避免循环依赖
    const { airalo } = require('../config/airalo');
    return airalo;
  }

  /**
   * 初始化token
   * @returns {Promise<string>} token
   */
  async initialize() {
    try {
      const airalo = this._getAiralo();
      await airalo.initialize();
      this.token = airalo.token;
      
      // 尝试从token中解析过期时间（JWT格式）
      if (this.token) {
        this.tokenExpiresAt = this.parseTokenExpiration(this.token);
      }
      
      this.logger.info('TokenManager initialized successfully');
      if (this.tokenExpiresAt) {
        this.logger.info(`Token expires at: ${this.tokenExpiresAt.toISOString()}`);
      }
      
      return this.token;
    } catch (error) {
      this.logger.error('TokenManager initialization failed:', error);
      throw error;
    }
  }

  /**
   * 解析JWT token获取过期时间
   * @param {string} token - JWT token
   * @returns {Date|null} 过期时间
   */
  parseTokenExpiration(token) {
    try {
      // JWT格式: header.payload.signature
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      // 解码payload（base64）
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      
      // 检查是否有exp字段（Unix时间戳，秒）
      if (payload.exp) {
        return new Date(payload.exp * 1000);
      }
      
      return null;
    } catch (error) {
      this.logger.warn('Failed to parse token expiration:', error.message);
      return null;
    }
  }

  /**
   * 检查token是否即将过期
   * @returns {boolean} 是否即将过期
   */
  isTokenExpiringSoon() {
    if (!this.tokenExpiresAt) {
      // 如果无法解析过期时间，保守处理：假设1小时后过期
      return false;
    }

    const now = new Date();
    const timeUntilExpiry = this.tokenExpiresAt.getTime() - now.getTime();
    
    // 如果剩余时间少于刷新缓冲时间，认为即将过期
    return timeUntilExpiry < this.refreshBufferTime;
  }

  /**
   * 检查token是否已过期
   * @returns {boolean} 是否已过期
   */
  isTokenExpired() {
    if (!this.tokenExpiresAt) {
      return false; // 无法判断时，假设未过期
    }

    const now = new Date();
    return now >= this.tokenExpiresAt;
  }

  /**
   * 刷新token
   * @param {boolean} force - 是否强制刷新
   * @returns {Promise<string>} 新的token
   */
  async refreshToken(force = false) {
    // 如果正在刷新，等待正在进行的刷新完成
    if (this.isRefreshing && this.refreshPromise) {
      this.logger.info('Token refresh already in progress, waiting...');
      return this.refreshPromise;
    }

    // 如果不强制刷新且token未过期，直接返回当前token
    if (!force && this.token && !this.isTokenExpired() && !this.isTokenExpiringSoon()) {
      return this.token;
    }

    // 开始刷新
    this.isRefreshing = true;
    this.refreshPromise = this._doRefresh();

    try {
      const newToken = await this.refreshPromise;
      return newToken;
    } finally {
      this.isRefreshing = false;
      this.refreshPromise = null;
    }
  }

  /**
   * 执行token刷新
   * @private
   * @returns {Promise<string>} 新的token
   */
  async _doRefresh() {
    try {
      this.logger.info('Refreshing Airalo token...');
      
      const airalo = this._getAiralo();
      await airalo.initialize();
      this.token = airalo.token;
      
      if (this.token) {
        this.tokenExpiresAt = this.parseTokenExpiration(this.token);
        if (this.tokenExpiresAt) {
          this.logger.info(`Token refreshed successfully, expires at: ${this.tokenExpiresAt.toISOString()}`);
        } else {
          this.logger.info('Token refreshed successfully (expiration time unknown)');
        }
      }
      
      return this.token;
    } catch (error) {
      this.logger.error('Token refresh failed:', error);
      throw error;
    }
  }

  /**
   * 获取当前token（如果即将过期则自动刷新）
   * @returns {Promise<string>} token
   */
  async getToken() {
    // 如果token不存在，初始化
    if (!this.token) {
      return await this.initialize();
    }

    // 如果token已过期或即将过期，刷新
    if (this.isTokenExpired() || this.isTokenExpiringSoon()) {
      return await this.refreshToken(true);
    }

    return this.token;
  }

  /**
   * 处理401错误，刷新token并重试
   * @param {Function} retryFn - 重试函数
   * @param {number} maxRetries - 最大重试次数
   * @returns {Promise<any>} 重试结果
   */
  async handle401Error(retryFn, maxRetries = 1) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // 如果是重试，先刷新token
        if (attempt > 0) {
          this.logger.info(`Retrying after 401 error (attempt ${attempt}/${maxRetries})...`);
          await this.refreshToken(true);
        }
        
        return await retryFn();
      } catch (error) {
        const is401 = error?.response?.status === 401 || 
                     error?.status === 401 ||
                     (error?.message && error.message.includes('401'));
        
        if (is401 && attempt < maxRetries) {
          this.logger.warn('401 error detected, will retry after token refresh...');
          continue;
        }
        
        // 如果不是401错误，或者已达到最大重试次数，抛出错误
        throw error;
      }
    }
  }
}

// 创建单例实例
const tokenManager = new TokenManager();

module.exports = tokenManager;

