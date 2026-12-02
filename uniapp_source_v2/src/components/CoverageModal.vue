<template>
  <view v-if="visible" class="modal-overlay-cover" @click="handleOverlayClick">
    <view class="modal-content-cover" @click.stop>
      <view class="modal-header-cover">
        <text class="modal-title-cover">{{ title }}</text>
        <view class="modal-close-cover" @click.stop="handleClose">
          <span class="iconfont icon-close"></span>
        </view>
      </view>
      <view class="modal-search-cover">
        <view class="search-input-wrapper">
          <span class="iconfont icon-search search-icon"></span>
          <input 
            type="text" 
            class="search-input" 
            :placeholder="t('home.countrySearchPlaceholder')" 
            v-model="searchKeyword"
            @input="handleSearchInput"
          />
          <view v-if="searchKeyword" class="clear-btn" @click.stop="clearSearch">
            <span class="iconfont icon-close"></span>
          </view>
        </view>
        <view v-if="searchKeyword" class="search-result-info">
          <text class="result-text">{{ t('home.foundCountries', { count: searchResultCount }) }}</text>
        </view>
      </view>
      <view class="modal-body-cover">
        <view 
          class="country-item" 
          v-for="country in filteredCountries" 
          :key="country.id"
        >
          <view class="country-flag">
            <image 
              :src="country.image_url" 
              :alt="country.title"
              class="country-flag-image"
              mode="aspectFit"
            />
          </view>
          <text class="country-name">{{ country.title }}</text>
          <view v-if="showNetworks && country.networks && country.networks.length > 0" class="country-networks">
            <view 
              v-for="(network, networkIndex) in country.networks" 
              :key="networkIndex"
              class="network-badge-item"
            >
              <text class="network-name-text">{{ network.name }}</text>
              <text 
                v-for="(type, typeIndex) in network.types" 
                :key="typeIndex"
                class="network-type-badge"
              >
                {{ type.replace(/"/g, '') }}
              </text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  countries: {
    type: Array,
    default: () => []
  },
  title: {
    type: String,
    default: () => t('home.coverageTitle')
  },
  showNetworks: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const searchKeyword = ref('')

watch(() => props.visible, (isVisible) => {
  if (!isVisible) {
    searchKeyword.value = ''
  }
})

const filteredCountries = computed(() => {
  if (!props.countries || props.countries.length === 0) return []
  
  if (!searchKeyword.value.trim()) {
    return props.countries
  }
  
  const keyword = searchKeyword.value.toLowerCase().trim()
  
  return props.countries.filter(country => {
    const title = country.title?.toLowerCase() || ''
    return title.includes(keyword)
  })
})

const searchResultCount = computed(() => {
  return filteredCountries.value.length
})

const handleSearchInput = () => {
}

const clearSearch = () => {
  searchKeyword.value = ''
}

const handleClose = () => {
  emit('close')
}

const handleOverlayClick = () => {
  handleClose()
}
</script>

<style lang="scss" scoped>
.modal-overlay-cover {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}

.modal-content-cover {
  background: white;
  width: 90%;
  max-width: max(80vw, 20rem);
  max-height: 70vh;
  border-radius: max(1vh, 0.5rem);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header-cover {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
}

.modal-title-cover {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
  color: #1a1a1a;
}

.modal-close-cover {
  width: max(8vw, 2rem);
  height: max(8vw, 2rem);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.95);
  }
}

.modal-close-cover .iconfont {
  font-size: max(4vw, 1.5rem);
  font-weight: bold;
}

.modal-search-cover {
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: #f8f9fa;
  border-radius: max(1vh, 0.5rem);
  padding: max(0.5vh, 0.4rem) max(2vw, 1rem);
}

.search-icon {
  color: #999;
  font-size: max(3vw, 1rem);
  margin-right: max(1vw, 0.5rem);
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: max(2.5vw, 0.875rem);
  color: #333;
  outline: none;
}

.search-input::placeholder {
  color: #999;
}

.clear-btn {
  width: max(6vw, 1.5rem);
  height: max(6vw, 1.5rem);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.clear-btn .iconfont {
  font-size: max(2.5vw, 0.8rem);
  color: #999;
}

.search-result-info {
  margin-top: max(0.5vh, 0.3rem);
}

.result-text {
  font-size: max(2vw, 0.75rem);
  color: #666;
}

.modal-body-cover {
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  overflow-y: auto;
  flex: 1;
  -webkit-overflow-scrolling: touch;
}

.country-item {
  display: flex;
  align-items: center;
  padding: max(1.5vh, 0.75rem) 0;
  border-bottom: 1px solid #f0f0f0;
  gap: max(2vw, 1rem);
  
  &:last-child {
    border-bottom: none;
  }
}

.country-flag {
  width: max(8vw, 3rem);
  height: max(5vw, 2rem);
  border-radius: max(0.5vh, 0.25rem);
  overflow: hidden;
  flex-shrink: 0;
}

.country-flag-image {
  width: 100%;
  height: 100%;
}

.country-name {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  flex: 1;
}

.country-networks {
  display: flex;
  flex-direction: column;
  gap: max(0.5vh, 0.3rem);
  flex: 1;
  align-items: flex-end;
}

.network-badge-item {
  display: flex;
  align-items: center;
  gap: max(1vw, 0.5rem);
  justify-content: flex-end;
}

.network-name-text {
  font-size: max(2vw, 0.75rem);
  color: #666;
  font-weight: 500;
}

.network-type-badge {
  background: linear-gradient(135deg, #f8f9ff 0%, #e3e7fa 100%);
  color: #667eea;
  font-size: max(1.5vw, 0.6rem);
  padding: max(0.2vh, 0.1rem) max(1vw, 0.4rem);
  border-radius: max(0.5vh, 0.25rem);
  font-weight: 500;
  border: 1px solid rgba(102, 126, 234, 0.2);
}

@media screen and (max-width: 350px) {
  .modal-content-cover {
    width: 95%;
    max-width: max(90vw, 18rem);
  }
  
  .modal-header-cover {
    padding: max(1vh, 0.5rem) max(3vw, 1rem);
  }
  
  .modal-search-cover {
    padding: max(1vh, 0.5rem) max(3vw, 1rem);
  }
  
  .modal-body-cover {
    padding: max(1vh, 0.5rem) max(3vw, 1rem);
  }
}
</style>

