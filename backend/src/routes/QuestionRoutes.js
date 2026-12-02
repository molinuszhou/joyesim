/**
 * 常见问题路由类
 * 定义常见问题相关的API路由
 */

const express = require('express');
const QuestionController = require('../controllers/QuestionController');
const { cacheMiddleware } = require('../redis/RedisCache');

class QuestionRoutes {
  constructor() {
    this.router = express.Router();
    this.questionController = new QuestionController();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    this.router.get(
      '/categories',
      cacheMiddleware({ keyPrefix: 'questions:categories', ttl: 50, includeQuery: true }),
      (req, res) => this.questionController.getCategories(req, res)
    );

    this.router.get(
      '/categories/:categoryId/articles',
      cacheMiddleware({ keyPrefix: 'questions:articles', ttl: 45, includeQuery: true }),
      (req, res) => this.questionController.getArticlesByCategory(req, res)
    );

    this.router.get(
      '/articles/:publicId',
      cacheMiddleware({ keyPrefix: 'questions:article', ttl: 45 }),
      (req, res) => this.questionController.getArticleDetail(req, res)
    );

    this.router.get(
      '/search',
      cacheMiddleware({ keyPrefix: 'questions:search', ttl: 30, includeQuery: true }),
      (req, res) => this.questionController.searchArticles(req, res)
    );
  }

  /**
   * 获取路由实例
   * @returns {Object} Express路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = QuestionRoutes;

