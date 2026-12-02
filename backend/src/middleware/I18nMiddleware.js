const I18nHelper = require('../utils/i18nHelper');
const { getLogger } = require('../config/logger');

/**
 * 国际化中间件
 * 检测请求的语言并在请求对象中添加语言信息
 */
class I18nMiddleware {
  constructor() {
    this.logger = getLogger('i18n-middleware');
    this.i18nHelper = new I18nHelper();
  }

  /**
   * 语言检测中间件
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  detectLanguage(req, res, next) {
    try {
      // 检测语言
      const language = this.i18nHelper.detectLanguage(req);
      
      // 将语言信息添加到请求对象
      req.language = language;
      req.i18n = this.i18nHelper;
      
      // 添加响应方法到res对象
      res.i18nResponse = (success, key, data = null) => {
        const response = this.i18nHelper.createResponse(success, key, data, language);
        return res.status(200).json(response);
      };

      res.i18nSuccess = (key, data = null) => {
        return res.i18nResponse(true, key, data);
      };

      res.i18nError = (key, statusCode = 400) => {
        const response = this.i18nHelper.createResponse(false, key, null, language);
        return res.status(statusCode).json(response);
      };

      next();
    } catch (error) {
      this.logger.error('语言检测中间件错误:', error);
      // 出错时使用默认语言
      req.language = 'zh-CN';
      req.i18n = this.i18nHelper;
      next();
    }
  }

  /**
   * 错误处理中间件
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  errorHandler(err, req, res, next) {
    this.logger.error('服务器错误:', err);
    
    const language = req.language || 'zh-CN';
    const response = this.i18nHelper.createResponse(false, 'server_error', null, language);
    
    res.status(500).json(response);
  }

  /**
   * 404处理中间件
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  notFoundHandler(req, res, next) {
    const language = req.language || 'zh-CN';
    const response = this.i18nHelper.createResponse(false, 'api_not_found', {
      path: req.originalUrl,
      method: req.method,
      timestamp: new Date().toISOString()
    }, language);
    
    res.status(404).json(response);
  }
}

module.exports = I18nMiddleware; 