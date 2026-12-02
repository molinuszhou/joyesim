<template>
  <view class="search-panel">
    <slot name="search-bar"></slot>
    <view 
      class="result-panel"
      v-if="showPanel"
      :style="panelStyle"
    >
      <view v-if="loading" class="loading">
        <slot name="loading">
          <text class="loading-spinner"></text>
        </slot>
      </view>
      <view v-else-if="results && (results.countries || results.regions || results.globals)" style="padding:0.5rem 1.2rem;">
        <!-- 本地按钮 -->
        <view class="result-item btn-normal">{{ t('searchPanel.local') }}</view>
        <!-- 国家项 -->
        <view v-for="country in results.countries" :key="country.id" class="result-item country-row" @click="handleCountryClick(country)">
          <!-- <text class="country-label">{{ country.title }}</text> -->
           <text class="country-label">{{ country.languageName }}</text>
          <!-- <text class="country-desc">数据/通话/短信</text> -->
          <image :src="country.image_url" class="country-icon-img" mode="aspectFit" />
        </view>
        <!-- 区域按钮 -->
        <view class="result-item btn-normal">{{ t('searchPanel.regional') }}</view>
        <!-- 区域项 -->
        <view v-for="region in results.regions" :key="region.id" class="result-item region-row" @click="handleRegionClick(region)">
          <text class="region-label">{{ region.languageName }}</text>
          <image :src="region.image_url" class="region-icon-img" mode="aspectFit" />
        </view>
        <!-- 全球按钮 -->
        <view class="result-item btn-normal">{{ t('searchPanel.global') }}</view>
        <!-- Discover项 -->
        <view v-for="global in results.globals" :key="global.id" class="result-item discover-row" @click="handleDiscoverClick(global)">
          <text class="discover-label">{{ global.languageName }}</text>
          <image src="/static/img/world.png" class="discover-icon-img" mode="aspectFit" />
        </view>
      </view>
      <view v-else-if="keyword && !loading" class="no-result">
        <slot name="no-result">{{ t('searchPanel.noResults') }}</slot>
      </view>
    </view>
  </view>
</template>

<script>
import { t } from '@/utils/i18n.js'

export default {
  name: 'SearchPanel',
  props: {
    placeholder: {
      type: String,
      default: '搜索可用于200多个国家和地区的...'
    },
    value: String,
    loading: Boolean,
    results: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      keyword: this.value || ''
    }
  },
  computed: {
    showPanel() {
      return this.keyword && (this.loading || this.results.countries || this.results.regions || this.results.globals || !this.loading)
    },
    panelStyle() {
      return {
        position: 'absolute',
        left: 0,
        right: 0,
        width: '100%',
        'z-index': 99
      }
    }
  },
  watch: {
    value(val) {
      this.keyword = val
    },
    keyword(val) {
      this.$emit('input', val)
    }
  },
  methods: {
    t,
    onInput(e) {
      this.keyword = e.detail.value
    },
    clear() {
      this.keyword = ''
      this.$emit('input', '')
    },
    // 处理国家点击
    handleCountryClick(country) {
      console.log('选择国家:', country)
      // 发出事件通知父组件切换到本地eSIM选项卡并处理国家选择
      this.$emit('country-selected', {
        type: 'country',
        data: country,
        tab: 'local'
      })
      // 清空搜索关键字
      this.keyword = ''
      this.$emit('input', '')
    },
    // 处理区域点击
    handleRegionClick(region) {
      console.log('选择区域:', region)
      // 发出事件通知父组件切换到区域eSIM选项卡并处理区域选择
      this.$emit('region-selected', {
        type: 'region',
        data: region,
        tab: 'regional'
      })
      // 清空搜索关键字
      this.keyword = ''
      this.$emit('input', '')
    },
    // 处理Discover点击
    handleDiscoverClick(global) {
      console.log('选择Discover:', global)
      // 发出事件通知父组件切换到全球eSIM选项卡
      this.$emit('discover-selected', {
        type: 'discover',
        data: global,
        tab: 'global'
      })
      // 清空搜索关键字
      this.keyword = ''
      this.$emit('input', '')
    }
  }
}
</script>

<style scoped>
.search-panel {
  width: 100%;
  position: relative;
}
.search-bar {
  display: flex;
  align-items: center;
  background: #f7f7f7;
  border-radius: 1rem;
  padding: 0.2rem 0.8rem;
  margin-bottom: 1rem;
}
.search-icon {
  font-size: 1.2rem;
  color: #888;
  margin-right: 0.5rem;
}
.search-input {
  flex: 1;
  font-size: 1rem;
  background: transparent;
  border: none;
  outline: none;
  padding: 0.5em 0;
}
.close-icon {
  font-size: 1.1rem;
  color: #bbb;
  margin-left: 0.5rem;
  cursor: pointer;
}
.result-panel {
  background: #fff;
  border-radius: 0.5rem;
  box-shadow: 0 0.2rem 1rem rgba(0,0,0,0.12);
  min-height: 4rem;
  max-height: 60vh;
  overflow-y: auto;
  width: 100%;
  position: absolute;
  left: 0;
  right: 0;
  z-index: 99;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}
.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 3rem;
}
.loading-spinner {
  width: 2rem;
  height: 2rem;
  border: 0.2rem solid #eee;
  border-top: 0.2rem solid #888;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  display: inline-block;
}
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.result-item {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  min-height: 2rem;
  font-size: 1rem;
  margin: 0.5rem 0rem;
}
.btn-normal {
  background: #fff;
  border-radius: 0.3rem;
  box-shadow: 0 0.12rem 0.5rem rgba(0,0,0,0.08);
  font-weight: 500;
  color: #222;
  display: flex;
  align-items: center;
  width: 30%;
  margin-left: 0;
  margin-right: auto;
  justify-content: center;
  border: 1px solid #ccc;
}
.btn-gradient {
  background: linear-gradient(90deg, #0a2e4a 0%, #3ad0ff 100%);
  border-radius: 0.6rem;
  color: #fff;
  font-weight: 600;
  padding: 0.5rem 1.2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.country-row, .region-row, .discover-row {
  display: flex;
  align-items: center;
  width: 100%;
  justify-content: space-between;
  cursor: pointer;
  transition: background-color 0.2s ease;
  border-radius: 0.3rem;
  padding: 0.5rem;
}

.country-row:hover, .region-row:hover, .discover-row:hover {
  background-color: #f5f5f5;
}

.country-row:active, .region-row:active, .discover-row:active {
  background-color: #e8e8e8;
}
.country-label, .region-label, .discover-label {
  font-size: 1.0rem;
  font-weight: 500;
  color: #222;
}
.country-desc {
  font-size: 0.95rem;
  color: #888;
  margin-left: 0.8rem;
  margin-right: 0.8rem;
}
.country-icon-img, .region-icon-img, .discover-icon-img {
  width: 2.2rem;
  height: 1.4rem;
  border-radius: 0.3rem;
  object-fit: contain;
  background: #f5f6fa;
}
.no-result {
  text-align: center;
  color: #aaa;
  font-size: 1rem;
  margin: 2rem;
}
</style> 