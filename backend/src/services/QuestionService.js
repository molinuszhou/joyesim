/**
 * 常见问题服务类
 * 处理常见问题相关的业务逻辑
 */

const { executeQuery } = require('../config/database');
const { getLogger } = require('../config/logger');

class QuestionService {
  constructor() {
    this.logger = getLogger('question-service');
  }

  /**
   * 获取所有分类列表
   * @param {string} language - 语言代码 (zh-CN, zh-TW, en)
   * @returns {Object} 操作结果
   */
  async getCategories(language = 'zh-CN') {
    try {
      const categories = await executeQuery(
        `SELECT 
          id,
          category_id,
          CASE 
            WHEN ? = 'zh-CN' THEN name_zh_cn
            WHEN ? = 'zh-TW' THEN name_zh_tw
            ELSE name_en
          END as name,
          icon,
          sort_order
         FROM question_categories
         ORDER BY sort_order ASC`,
        [language, language]
      );

      return {
        success: true,
        message: 'categories_fetched',
        data: categories
      };
    } catch (error) {
      this.logger.error('获取分类列表失败:', error);
      return {
        success: false,
        message: 'categories_fetch_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取指定分类下的文章列表
   * @param {number} categoryId - 分类ID
   * @param {string} language - 语言代码
   * @param {Object} options - 查询选项 (page, limit)
   * @returns {Object} 操作结果
   */
  async getArticlesByCategory(categoryId, language = 'zh-CN', options = {}) {
    try {
      const { page = 1, limit = 100 } = options;
      const offset = (page - 1) * limit;

      const articles = await executeQuery(
        `SELECT 
          id,
          public_id,
          slug,
          CASE 
            WHEN ? = 'zh-CN' THEN title_zh_cn
            WHEN ? = 'zh-TW' THEN title_zh_tw
            ELSE title_en
          END as title,
          CASE 
            WHEN ? = 'zh-CN' THEN excerpt_zh_cn
            WHEN ? = 'zh-TW' THEN excerpt_zh_tw
            ELSE excerpt_en
          END as excerpt,
          published_at
         FROM questions
         WHERE category_id = ?
         ORDER BY published_at DESC, id ASC
         LIMIT ? OFFSET ?`,
        [language, language, language, language, categoryId, limit, offset]
      );

      // 获取总数
      const countResult = await executeQuery(
        `SELECT COUNT(*) as total FROM questions WHERE category_id = ?`,
        [categoryId]
      );

      return {
        success: true,
        message: 'articles_fetched',
        data: {
          articles,
          pagination: {
            page,
            limit,
            total: countResult[0].total,
            pages: Math.ceil(countResult[0].total / limit)
          }
        }
      };
    } catch (error) {
      this.logger.error('获取文章列表失败:', error);
      return {
        success: false,
        message: 'articles_fetch_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取文章详情
   * @param {string} publicId - 文章公共ID
   * @param {string} language - 语言代码
   * @returns {Object} 操作结果
   */
  async getArticleDetail(publicId, language = 'zh-CN') {
    try {
      const articles = await executeQuery(
        `SELECT 
          id,
          category_id,
          public_id,
          slug,
          CASE 
            WHEN ? = 'zh-CN' THEN title_zh_cn
            WHEN ? = 'zh-TW' THEN title_zh_tw
            ELSE title_en
          END as title,
          CASE 
            WHEN ? = 'zh-CN' THEN excerpt_zh_cn
            WHEN ? = 'zh-TW' THEN excerpt_zh_tw
            ELSE excerpt_en
          END as excerpt,
          CASE 
            WHEN ? = 'zh-CN' THEN content_zh_cn
            WHEN ? = 'zh-TW' THEN content_zh_tw
            ELSE content_en
          END as content,
          published_at,
          created_at,
          updated_at
         FROM questions
         WHERE public_id = ?`,
        [language, language, language, language, language, language, publicId]
      );

      if (articles.length === 0) {
        return {
          success: false,
          message: 'article_not_found',
          error: 'Article not found'
        };
      }

      return {
        success: true,
        message: 'article_fetched',
        data: articles[0]
      };
    } catch (error) {
      this.logger.error('获取文章详情失败:', error);
      return {
        success: false,
        message: 'article_fetch_failed',
        error: error.message
      };
    }
  }

  /**
   * 搜索文章
   * @param {string} keyword - 搜索关键词
   * @param {string} language - 语言代码
   * @param {Object} options - 查询选项
   * @returns {Object} 操作结果
   */
  async searchArticles(keyword, language = 'zh-CN', options = {}) {
    try {
      const { page = 1, limit = 20, categoryId } = options;
      const offset = (page - 1) * limit;

      let whereClause = `WHERE (
        CASE 
          WHEN ? = 'zh-CN' THEN CONCAT(IFNULL(title_zh_cn, ''), ' ', IFNULL(content_zh_cn, ''))
          WHEN ? = 'zh-TW' THEN CONCAT(IFNULL(title_zh_tw, ''), ' ', IFNULL(content_zh_tw, ''))
          ELSE CONCAT(IFNULL(title_en, ''), ' ', IFNULL(content_en, ''))
        END
      ) LIKE ?`;
      
      let params = [language, language, `%${keyword}%`];

      if (categoryId) {
        whereClause += ' AND category_id = ?';
        params.push(categoryId);
      }

      const articles = await executeQuery(
        `SELECT 
          id,
          category_id,
          public_id,
          slug,
          CASE 
            WHEN ? = 'zh-CN' THEN title_zh_cn
            WHEN ? = 'zh-TW' THEN title_zh_tw
            ELSE title_en
          END as title,
          CASE 
            WHEN ? = 'zh-CN' THEN excerpt_zh_cn
            WHEN ? = 'zh-TW' THEN excerpt_zh_tw
            ELSE excerpt_en
          END as excerpt,
          published_at
         FROM questions
         ${whereClause}
         ORDER BY published_at DESC
         LIMIT ? OFFSET ?`,
        [language, language, language, language, ...params, limit, offset]
      );

      // 获取总数
      const countResult = await executeQuery(
        `SELECT COUNT(*) as total FROM questions ${whereClause}`,
        params
      );

      return {
        success: true,
        message: 'search_success',
        data: {
          articles,
          pagination: {
            page,
            limit,
            total: countResult[0].total,
            pages: Math.ceil(countResult[0].total / limit)
          }
        }
      };
    } catch (error) {
      this.logger.error('搜索文章失败:', error);
      return {
        success: false,
        message: 'search_failed',
        error: error.message
      };
    }
  }
}

module.exports = QuestionService;

