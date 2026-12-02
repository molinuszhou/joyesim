// 常见问题 Questions 相关 API 封装
import { get } from './request.js'

/**
 * 获取所有问题分类列表
 * GET /api/questions/categories
 */
export const getQuestionCategories = () => {
  return get('/questions/categories')
}

/**
 * 获取指定分类下的文章列表
 * GET /api/questions/categories/:categoryId/articles
 * @param {number|string} categoryId - 分类 ID
 * @param {Object} params - 分页参数 { page, limit }
 */
export const getQuestionArticlesByCategory = (categoryId, params = {}) => {
  if (!categoryId && categoryId !== 0) {
    return Promise.resolve({
      success: false,
      message: 'invalid_category_id'
    })
  }
  return get(`/questions/categories/${categoryId}/articles`, params)
}

/**
 * 获取文章详情
 * GET /api/questions/articles/:publicId
 * @param {string} publicId - 文章公共 ID
 */
export const getQuestionArticleDetail = (publicId) => {
  if (!publicId) {
    return Promise.resolve({
      success: false,
      message: 'invalid_article_id'
    })
  }
  return get(`/questions/articles/${publicId}`)
}

/**
 * 搜索文章
 * GET /api/questions/search
 * @param {Object} params - 查询参数 { keyword, q, page, limit, categoryId }
 */
export const searchQuestionArticles = (params = {}) => {
  return get('/questions/search', params)
}

export default {
  getQuestionCategories,
  getQuestionArticlesByCategory,
  getQuestionArticleDetail,
  searchQuestionArticles
}


