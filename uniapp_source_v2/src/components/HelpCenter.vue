<template>
  <view class="help-center-container">
    <!-- 页面一：分类列表 -->
    <view v-if="viewMode === 'categories'" class="page page-categories">
      <!-- 搜索区域 -->
      <!-- <view class="search-card">
        <input
          class="search-input"
          type="text"
          v-model="keyword"
          :placeholder="t('profile.helpCenterSearchPlaceholder') || t('common.search')"
          @confirm="handleSearch"
        />
        <button class="search-button" @click="handleSearch">
          {{ t('common.search') }}
        </button>
      </view> -->

      <!-- 分类加载中 -->
      <view v-if="categoriesLoading" class="loading-container">
        <view class="loading-spinner"></view>
        <text class="loading-text">{{ t('common.loading') }}</text>
      </view>

      <!-- 分类卡片列表 -->
      <view v-else>
        <view v-if="categories.length">
          <view
            v-for="category in categories"
            :key="category.category_id"
            class="category-card"
            @click="openCategory(category)"
          >
            <view class="category-icon-wrapper">
              <view class="category-icon-circle">
                <image
                  class="category-icon-img"
                  :class="{
                    'category-icon-img-small': category.category_id !== 1
                  }"
                  :src="getCategoryIcon(category)"
                  mode="aspectFit"
                />
              </view>
            </view>
            <view class="category-name-wrapper">
              <text class="category-name-main">{{ category.name }}</text>
            </view>
          </view>
        </view>
        <view v-else class="empty-text">
          {{ t('common.noData') || t('profile.emptyHelpCenter') }}
        </view>
      </view>
    </view>

    <!-- 页面二：某个分类下的文章列表 -->
    <view
      v-else-if="viewMode === 'articles'"
      class="page page-articles"
    >
      <view class="page-header">
        <text
          class="back-arrow iconfont icon-arrowleft"
          @click="goBackToCategories"
        ></text>
        <text class="back-text">{{ t('profile.helpCenterViewAllCategories') || t('profile.helpCenter') }}</text>
      </view>
      <view class="page-title">
        <text class="page-title-text">{{ selectedCategory?.name }}</text>
      </view>

      <view v-if="articlesLoading" class="loading-container">
        <view class="loading-spinner"></view>
        <text class="loading-text">{{ t('common.loading') }}</text>
      </view>
      <view v-else-if="categoryArticles.length === 0" class="empty-text">
        {{ t('common.noData') || t('profile.emptyHelpCenter') }}
      </view>
      <view v-else>
        <view
          v-for="article in categoryArticles"
          :key="article.public_id"
          class="article-card"
          @click="openArticle(article)"
        >
          <view class="article-card-inner">
            <text class="article-title-main">{{ article.title }}</text>
            <text class="article-arrow iconfont icon-arrowright"></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 页面三：文章详情（HTML 渲染） -->
    <view
      v-else-if="viewMode === 'articleDetail'"
      class="page page-article-detail"
    >
      <view class="page-header">
        <text
          class="back-arrow iconfont icon-arrowleft"
          @click="goBackToArticles"
        ></text>
        <text class="back-text">{{ t('profile.helpCenterViewRelated') || t('profile.helpCenter') }}</text>
      </view>

      <view class="detail-title-wrapper">
        <text class="detail-title-main">{{ currentArticle?.title }}</text>
      </view>

      <scroll-view scroll-y class="detail-scroll">
        <view class="detail-content-wrapper">
          <!-- 后端直接返回 HTML 字符串，这里用 rich-text 按 HTML 渲染 -->
          <rich-text
            v-if="currentArticleDetail && currentArticleDetail.content"
            :nodes="currentArticleDetail.content"
          />
          <view v-else class="loading-container">
            <view class="loading-spinner"></view>
            <text class="loading-text">{{ t('common.loading') }}</text>
          </view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { t } from '@/utils/i18n.js'
import '@/static/fonts/iconfont.css'
import {
  getQuestionCategories,
  getQuestionArticlesByCategory,
  getQuestionArticleDetail,
  searchQuestionArticles
} from '@/api/questions.js'

const viewMode = ref('categories') // 'categories' | 'articles' | 'articleDetail'

const categories = ref([])
const categoriesLoading = ref(false)

const selectedCategory = ref(null)
const categoryArticles = ref([])
const articlesLoading = ref(false)

const keyword = ref('')

const currentArticle = ref(null)
const currentArticleDetail = ref(null)

// 根据分类 ID 使用本地图片图标
const getCategoryIcon = (category) => {
  const id = category?.category_id
  if (id === 1) {
    return '/static/img/logo_black.png'
  }
  if (id === 2) {
    return '/static/img/error.png'
  }
  if (id === 3) {
    return '/static/img/manager.png'
  }
  // 兜底图标
  return '/static/img/logo.png'
}

const loadCategories = async () => {
  categoriesLoading.value = true
  try {
    const res = await getQuestionCategories()
    if (res && res.success && Array.isArray(res.data?.data || res.data)) {
      // 接口文档说明 data 为数组，但也有可能外层再包一层 data
      const list = Array.isArray(res.data?.data) ? res.data.data : res.data
      categories.value = list || []
    } else {
      categories.value = []
    }
  } finally {
    categoriesLoading.value = false
  }
}

const loadArticlesByCategory = async (category) => {
  if (!category || !category.category_id) return
  articlesLoading.value = true
  categoryArticles.value = []
  try {
    const res = await getQuestionArticlesByCategory(category.category_id, {
      page: 1,
      limit: 100
    })
    if (res && res.success) {
      const data = res.data?.data || res.data || {}
      categoryArticles.value = Array.isArray(data.articles) ? data.articles : []
    } else {
      categoryArticles.value = []
    }
  } finally {
    articlesLoading.value = false
  }
}

const openCategory = (category) => {
  selectedCategory.value = category
  viewMode.value = 'articles'
  loadArticlesByCategory(category)
}

const handleSearch = async () => {
  const value = keyword.value && keyword.value.trim()
  if (!value) return

  // 简化：搜索时直接跳到“文章列表”模式，展示搜索结果
  viewMode.value = 'articles'
  selectedCategory.value = {
    name: t('profile.helpCenterSearchResult') || t('common.searchResult')
  }
  articlesLoading.value = true
  categoryArticles.value = []
  const res = await searchQuestionArticles({
    keyword: value,
    page: 1,
    limit: 50
  })
  articlesLoading.value = false
  if (res && res.success) {
    const data = res.data?.data || res.data || {}
    categoryArticles.value = Array.isArray(data.articles) ? data.articles : []
  } else {
    categoryArticles.value = []
  }
}

const openArticle = async (article) => {
  if (!article || !article.public_id) return
  currentArticle.value = article
  currentArticleDetail.value = null
  viewMode.value = 'articleDetail'
  const res = await getQuestionArticleDetail(article.public_id)
  if (res && res.success) {
    const data = res.data?.data || res.data || {}
    currentArticleDetail.value = data
  }
}

const goBackToCategories = () => {
  viewMode.value = 'categories'
  selectedCategory.value = null
  categoryArticles.value = []
  keyword.value = ''
}

const goBackToArticles = () => {
  viewMode.value = 'articles'
}

onMounted(() => {
  loadCategories()
})
</script>

<style scoped lang="scss">
.help-center-container {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
  padding-bottom: max(1vh, 0.5rem);
}

.page {
  display: flex;
  flex-direction: column;
}

.search-card {
  background: #fff;
  border-radius: 1rem;
  padding: max(1.5vh, 0.75rem) max(3vw, 1.25rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.search-input {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  background: #f8f9fa;
  border: 0.0625rem solid transparent;
  font-size: 0.875rem;
}

.search-button {
  padding: 0rem 0.9rem;
  background: linear-gradient(to right, #667eea8a, #764ba2);
  color: #fff;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  border: none;
}

.category-card {
  background: #fff;
  border-radius: 1.5rem;
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  margin-bottom: max(2vh, 1rem);
  align-items: center;
}

.category-icon-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
//   margin-bottom: max(2vh, 1rem);
}

.category-icon-circle {
  width: 4rem;
  height: 4rem;
  border-radius: 2rem;
//   background: #9be3ff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.category-icon-img {
  width: 2.6rem;
  height: 2.6rem;
}

.category-icon-img-small {
  width: 2rem;
  height: 2rem;
}

.category-icon-text {
  font-size: 1.5rem;
}

.category-name-wrapper {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.category-name-main {
  font-size: 1.15rem;
  font-weight: 700;
  text-align: center;
}

.page-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: max(2vh, 1rem);
}

.back-arrow {
  font-size: 0.8rem;
  margin-right: 0.3rem;
}

.back-text {
  font-size: 0.9rem;
}

.page-title {
  margin-bottom: max(2vh, 1rem);
}

.page-title-text {
  font-size: 1.6rem;
  font-weight: 800;
}

.article-card {
  background: #fff;
  border-radius: 1.25rem;
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  margin-bottom: max(1.5vh, 0.75rem);
}

.article-card-inner {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}

.loading-text,
.empty-text {
  padding: 0.4rem 0;
  font-size: 0.85rem;
  color: #777;
}

.article-title-main {
  font-size: 1rem;
  font-weight: 600;
}

.article-arrow {
  font-size: 1.2rem;
}

.detail-title-wrapper {
  margin-bottom: max(2vh, 1rem);
}

.detail-title-main {
  font-size: 1.4rem;
  font-weight: 800;
  line-height: 1.4;
}

.detail-scroll {
  max-height: 60vh;
}

.detail-content-wrapper {
  font-size: 0.95rem;
}

/* 加载状态样式，参考其他页面 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 4rem) max(4vw, 2rem);
  text-align: center;
}

.loading-spinner {
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  border: 3rpx solid #f3f3f3;
  border-top: 3rpx solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: max(2vh, 1rem);
}

.loading-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>


