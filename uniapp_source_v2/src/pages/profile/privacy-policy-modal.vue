<template>
  <view v-if="visible" class="modal-overlay" @click="handleOverlayClick">
    <view class="modal-content" @click.stop>
      <view class="modal-header">
        <text class="modal-title">{{ privacyData.title }}</text>
        <view class="modal-close" @click="$emit('close')">
          <span class="iconfont icon-close"></span>
        </view>
      </view>
      
      <scroll-view class="modal-body" scroll-y>
        <view class="privacy-content">
          <view class="effective-date">{{ privacyData.effectiveDate }}</view>
          <view class="company-info">{{ privacyData.company }}</view>
          <view class="description">{{ privacyData.description }}</view>
          <view class="agreement">{{ privacyData.agreement }}</view>
          
          <view class="sections">
            <view 
              v-for="(section, index) in privacyData.sections" 
              :key="index"
              class="section"
            >
              <view class="section-title">{{ section.title }}</view>
              <view class="section-content">{{ section.content }}</view>
            </view>
          </view>
          
          <view class="footer">{{ privacyData.footer }}</view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { t, getLocale, currentLocale } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import privacyPolicyEn from '@/static/policy/privacy-policy-en.json'
import privacyPolicyZh from '@/static/policy/privacy-policy-zh.json'
import privacyPolicyZhTw from '@/static/policy/privacy-policy-zh-tw.json'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const currentLanguage = computed(() => currentLocale.value)
const privacyData = ref({})

// 根据当前语言加载对应的隐私政策数据
const loadPrivacyPolicy = () => {
  try {
    if (currentLanguage.value === 'zh-CN') {
      privacyData.value = privacyPolicyZh
    } else if (currentLanguage.value === 'zh-TW') {
      privacyData.value = privacyPolicyZhTw
    } else {
      privacyData.value = privacyPolicyEn
    }
  } catch (error) {
    console.error('Failed to load privacy policy:', error)
    // 如果加载失败，使用默认的英文版本
    privacyData.value = {
      title: 'Privacy Policy',
      effectiveDate: 'Effective date: 3 June 2024',
      company: 'JoyelleAsia, doing business as JoyeSIM (www.joyelleasia.com) ("JoyeSIM," "we," "us," or "our"), recognizes the importance of your privacy.',
      description: 'This Privacy Policy describes how we collect, use, share and protect your personal information, also known as personal data.',
      agreement: 'By registering an account or otherwise using or visiting any JoyeSIM website, application, product, software, tool, data feed, and/or service (collectively the "Service"), you understand and agree to the terms of this policy.',
      sections: [],
      footer: '©2025 JoyelleAsia All rights reserved'
    }
  }
}

const handleOverlayClick = () => {
  emit('close')
}

onMounted(() => {
  loadPrivacyPolicy()
})

// 监听语言变化
watch(currentLanguage, () => {
  loadPrivacyPolicy()
})

// 监听全局语言切换事件
onMounted(() => {
  uni.$on('localeChanged', () => {
    loadPrivacyPolicy()
  })
})

onUnmounted(() => {
  uni.$off('localeChanged')
})
</script>

<style lang="scss" scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(2vh, 1rem);
  box-sizing: border-box;
  /* 确保在所有设备上都能完美居中 */
  min-height: 100vh;
  min-height: 100dvh; /* 动态视口高度，适配移动端浏览器 */
}

.modal-content {
  width: 100%;
  max-width: min(90vw, 600px);
  height: min(80vh, calc(100vh - max(4vh, 2rem)));
  background: white;
  border-radius: max(2vh, 1rem);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 0 max(2vh, 20px) max(6vh, 60px) rgba(0, 0, 0, 0.3);
  animation: modalSlideIn 0.3s ease-out;
  max-height: calc(100vh - max(4vh, 2rem));
  /* 确保弹框在所有情况下都能完美居中 */
  transform: translateZ(0);
  will-change: transform;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(max(2vh, 20px)) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: max(2vh, 1.25rem) max(3vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
  background: #fff;
  position: sticky;
  top: 0;
  z-index: 10;
  flex-shrink: 0;
}

.modal-title {
  font-size: max(3.5vw, 1.125rem);
  font-weight: 600;
  color: #333;
  flex: 1;
}

.modal-close {
  width: max(4vw, 2rem);
  height: max(4vw, 2rem);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #f5f5f5;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background: #e0e0e0;
  }
  
  .iconfont {
    font-size: max(2vw, 1rem);
    color: #666;
  }
}

.modal-body {
  flex: 1;
  padding: 0;
  overflow: hidden;
  height: 0;
}

.privacy-content {
  padding: max(3vh, 1.5rem);
  line-height: 1.6;
  min-height: 100%;
}

.effective-date {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  margin-bottom: max(2vh, 1rem);
  font-style: italic;
}

.company-info {
  font-size: max(2.8vw, 1rem);
  color: #333;
  margin-bottom: max(2vh, 1rem);
  font-weight: 500;
}

.description {
  font-size: max(2.6vw, 0.9375rem);
  color: #555;
  margin-bottom: max(2vh, 1rem);
}

.agreement {
  font-size: max(2.6vw, 0.9375rem);
  color: #555;
  margin-bottom: max(3vh, 1.5rem);
  padding: max(2vh, 1rem);
  background: #f8f9fa;
  border-radius: max(1vh, 0.5rem);
  border-left: max(0.5vw, 0.25rem) solid #007bff;
}

.sections {
  margin-bottom: max(3vh, 1.5rem);
}

.section {
  margin-bottom: max(2.5vh, 1.25rem);
  
  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  font-size: max(2.8vw, 1rem);
  font-weight: 600;
  color: #333;
  margin-bottom: max(1vh, 0.5rem);
}

.section-content {
  font-size: max(2.5vw, 0.875rem);
  color: #555;
  white-space: pre-line;
}

.footer {
  font-size: max(2.2vw, 0.75rem);
  color: #999;
  text-align: center;
  padding-top: max(2.5vh, 1.25rem);
  border-top: 1px solid #f0f0f0;
  margin-top: max(2.5vh, 1.25rem);
}

/* 响应式设计 */
@media (max-width: 30rem) {
  .modal-content {
    width: 100%;
    height: min(85vh, calc(100vh - max(4vh, 2rem)));
  }
  
  .privacy-content {
    padding: max(2.5vh, 1.25rem);
  }
  
  .modal-header {
    padding: max(2vh, 1rem) max(2.5vw, 1.25rem);
  }
  
  .modal-title {
    font-size: max(3vw, 1rem);
  }
}

/* 小屏幕设备优化 */
@media (max-width: 20rem) {
  .modal-overlay {
    padding: max(1vh, 0.5rem);
  }
  
  .modal-content {
    height: min(90vh, calc(100vh - max(2vh, 1rem)));
  }
}

/* 横屏设备优化 */
@media (orientation: landscape) and (max-height: 40rem) {
  .modal-content {
    height: min(90vh, calc(100vh - max(2vh, 1rem)));
  }
  
  .privacy-content {
    padding: max(2vh, 1rem);
  }
}

/* iOS设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 2) {
  .modal-overlay {
    -webkit-overflow-scrolling: touch;
    overflow-scrolling: touch;
  }
  
  .modal-content {
    -webkit-transform: translateZ(0);
    transform: translateZ(0);
  }
}

/* Android设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 1.5) {
  .modal-overlay {
    -webkit-overflow-scrolling: touch;
    overflow-scrolling: touch;
  }
}

/* 高分辨率设备优化 */
@media screen and (-webkit-min-device-pixel-ratio: 3) {
  .modal-content {
    box-shadow: 0 max(1vh, 10px) max(3vh, 30px) rgba(0, 0, 0, 0.2);
  }
}
</style> 