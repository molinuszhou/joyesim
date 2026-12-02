/**
 * 常见问题控制器类
 * 处理常见问题相关的HTTP请求
 */

const QuestionService = require('../services/QuestionService');
const { getLogger } = require('../config/logger');

class QuestionController {
  constructor() {
    this.logger = getLogger('question-controller');
    this.questionService = new QuestionService();
  }

  /**
   * 获取所有分类列表
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getCategories(req, res) {
    try {
      const language = req.language || 'zh-CN';
      const result = await this.questionService.getCategories(language);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 500);
      }
    } catch (error) {
      this.logger.error('获取分类列表控制器错误:', error);
      res.i18nError('internal_server_error', 500);
    }
  }

  /**
   * 获取指定分类下的文章列表
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getArticlesByCategory(req, res) {
    try {
      const categoryId = parseInt(req.params.categoryId);
      const language = req.language || 'zh-CN';
      const { page = 1, limit = 100 } = req.query;

      if (isNaN(categoryId)) {
        return res.i18nError('invalid_category_id', 400);
      }

      const result = await this.questionService.getArticlesByCategory(
        categoryId,
        language,
        { page: parseInt(page), limit: parseInt(limit) }
      );

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 500);
      }
    } catch (error) {
      this.logger.error('获取文章列表控制器错误:', error);
      res.i18nError('internal_server_error', 500);
    }
  }

  /**
   * 获取文章详情
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async getArticleDetail(req, res) {
    try {
      const publicId = req.params.publicId;
      const language = req.language || 'zh-CN';

      if (!publicId) {
        return res.i18nError('invalid_article_id', 400);
      }

      const result = await this.questionService.getArticleDetail(publicId, language);

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, result.error === 'Article not found' ? 404 : 500);
      }
    } catch (error) {
      this.logger.error('获取文章详情控制器错误:', error);
      res.i18nError('internal_server_error', 500);
    }
  }

  /**
   * 搜索文章
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   */
  async searchArticles(req, res) {
    try {
      const keyword = req.query.keyword || req.query.q;
      const language = req.language || 'zh-CN';
      const { page = 1, limit = 20, categoryId } = req.query;

      if (!keyword) {
        return res.i18nError('keyword_required', 400);
      }

      const result = await this.questionService.searchArticles(
        keyword,
        language,
        {
          page: parseInt(page),
          limit: parseInt(limit),
          categoryId: categoryId ? parseInt(categoryId) : undefined
        }
      );

      if (result.success) {
        res.i18nSuccess(result.message, result.data);
      } else {
        res.i18nError(result.message, 500);
      }
    } catch (error) {
      this.logger.error('搜索文章控制器错误:', error);
      res.i18nError('internal_server_error', 500);
    }
  }
}

module.exports = QuestionController;

