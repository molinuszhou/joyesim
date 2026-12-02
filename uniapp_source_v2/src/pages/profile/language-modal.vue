<template>
  <view v-if="visible" class="modal-overlay" @click="handleOverlayClick">
    <view class="modal-content" @click.stop>
      <view class="modal-header">
        <text class="modal-title">{{ t('profile.language') }}</text>
        <view class="modal-close" @click="$emit('close')">
          <span class="iconfont icon-close"></span>
        </view>
      </view>
      
      <view class="modal-body">
        <view 
          class="language-option" 
          v-for="language in supportedLanguages" 
          :key="language.value"
          :class="{ active: currentLanguage === language.value }"
          @click="handleLanguageSelect(language)"
        >
          <view class="language-info">
            <text class="language-name">{{ language.label }}</text>
            <!-- <text class="language-code">{{ language.value }}</text> -->
          </view>
          <view class="language-check" v-if="currentLanguage === language.value">
            <span class="iconfont icon-check"></span>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { t, getSupportedLocales, setLocale } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  currentLanguage: {
    type: String,
    default: 'zh-CN'
  }
})

const emit = defineEmits(['close', 'select'])

const supportedLanguages = computed(() => getSupportedLocales())

const handleLanguageSelect = (language) => {
  if (setLocale(language.value)) {
    emit('select', language)
    emit('close')
  }
}

const handleOverlayClick = () => {
  emit('close')
}
</script>

<style lang="scss" scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  /* iOS Safari兼容性处理 */
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  /* 降级方案：如果backdrop-filter不支持，使用半透明背景 */
  // @supports not (backdrop-filter: blur(4px)) {
  //   background: rgba(0, 0, 0, 0.7);
  // }
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-content {
  width: 85vw;
  max-width: 400px;
  background: white;
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: modalSlideIn 0.3s ease-out;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #e8e8e8;
  background: white;
}

.modal-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.modal-close {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: all 0.2s ease;
  background: #f5f5f5;
  
  &:hover {
    background: #e8e8e8;
  }
  
  &:active {
    background: #d0d0d0;
    transform: scale(0.95);
  }
}

.modal-body {
  padding: 0;
  max-height: 60vh;
  overflow-y: auto;
}

.language-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:hover {
    background-color: #f8f9fa;
  }
  
  &:active {
    background-color: #e8e8e8;
    transform: scale(0.98);
  }
  
  &.active {
    background-color: #f0f8ff;
    
    .language-name {
      color: #667eea;
      font-weight: 600;
    }
  }
}

.language-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.language-name {
  font-size: 16px;
  color: #333;
  font-weight: 500;
}

.language-code {
  font-size: 12px;
  color: #666;
  text-transform: uppercase;
}

.language-check {
  color: #667eea;
  font-size: 18px;
}

@media screen and (max-width: 375px) {
  .modal-content {
    width: 90vw;
  }
  
  .modal-header {
    padding: 16px 20px;
  }
  
  .modal-title {
    font-size: 16px;
  }
  
  .language-option {
    padding: 14px 20px;
  }
  
  .language-name {
    font-size: 14px;
  }
  
  .language-code {
    font-size: 11px;
  }
}
</style> 