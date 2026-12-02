<template>
  <view class="test-container">
    <view class="header">
      <text class="title">{{ t('test.title') }}</text>
      <text class="subtitle">{{ t('test.subtitle') }}</text>
    </view>
    
    <view class="language-section">
      <text class="section-title">{{ t('test.currentLanguage') }}</text>
      <view class="current-language">
        <text class="language-text">{{ getCurrentLanguageName() }}</text>
        <text class="language-code">({{ currentLocale }})</text>
      </view>
    </view>
    
    <view class="language-switcher">
      <text class="section-title">{{ t('test.switchLanguage') }}</text>
      <view class="language-buttons">
        <button 
          class="lang-btn" 
          :class="{ active: currentLocale === 'zh-CN' }"
          @click="switchLanguage('zh-CN')"
        >
          {{ t('language.simplifiedChinese') }}
        </button>
        <button 
          class="lang-btn" 
          :class="{ active: currentLocale === 'zh-TW' }"
          @click="switchLanguage('zh-TW')"
        >
          {{ t('language.traditionalChinese') }}
        </button>
        <button 
          class="lang-btn" 
          :class="{ active: currentLocale === 'en' }"
          @click="switchLanguage('en')"
        >
          {{ t('language.english') }}
        </button>
      </view>
    </view>
    
    <view class="test-content">
      <text class="section-title">{{ t('test.sampleTexts') }}</text>
      <view class="text-samples">
        <view class="sample-item">
          <text class="sample-label">{{ t('test.navigation') }}:</text>
          <text class="sample-text">{{ t('nav.shop') }}, {{ t('nav.myEsim') }}, {{ t('nav.profile') }}</text>
        </view>
        <view class="sample-item">
          <text class="sample-label">{{ t('test.home') }}:</text>
          <text class="sample-text">{{ t('home.localEsim') }}, {{ t('home.regionalEsim') }}, {{ t('home.globalEsim') }}</text>
        </view>
        <view class="sample-item">
          <text class="sample-label">{{ t('test.auth') }}:</text>
          <text class="sample-text">{{ t('auth.login') }}, {{ t('auth.registerNow') }}, {{ t('auth.forgotPassword') }}</text>
        </view>
        <view class="sample-item">
          <text class="sample-label">{{ t('test.profile') }}:</text>
          <text class="sample-text">{{ t('profile.accountInfo') }}, {{ t('profile.savedCards') }}, {{ t('profile.orders') }}</text>
        </view>
      </view>
    </view>
    
    <view class="actions">
      <button class="action-btn" @click="goBack">{{ t('test.goBack') }}</button>
      <button class="action-btn primary" @click="refreshPage">{{ t('test.refresh') }}</button>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { t, setLocale, getLocale, currentLocale } from '@/utils/i18n.js'

const getCurrentLanguageName = () => {
  const languageMap = {
    'zh-CN': t('language.simplifiedChinese'),
    'zh-TW': t('language.traditionalChinese'),
    'en': t('language.english')
  }
  return languageMap[currentLocale.value] || t('language.simplifiedChinese')
}

const switchLanguage = (locale) => {
  if (setLocale(locale)) {
    uni.showToast({
      title: t('test.languageChanged'),
      icon: 'success'
    })
  }
}

const goBack = () => {
  uni.navigateBack()
}

const refreshPage = () => {
  uni.reLaunch({
    url: '/pages/test/i18n-test'
  })
}

onMounted(() => {
  console.log('当前语言:', currentLocale.value)
  console.log('测试翻译:', t('test.title'))
})
</script>

<style lang="scss" scoped>
.test-container {
  min-height: 100vh;
  padding: 20px;
  background: #f5f5f5;
}

.header {
  text-align: center;
  margin-bottom: 30px;
}

.title {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  display: block;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 16px;
  color: #666;
  display: block;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
  display: block;
}

.language-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.current-language {
  display: flex;
  align-items: center;
  gap: 8px;
}

.language-text {
  font-size: 16px;
  font-weight: 600;
  color: #667eea;
}

.language-code {
  font-size: 14px;
  color: #999;
}

.language-switcher {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.language-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.lang-btn {
  padding: 12px 16px;
  border: 2px solid #e8e8e8;
  border-radius: 8px;
  background: white;
  color: #333;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.3s ease;
  
  &.active {
    border-color: #667eea;
    background: #667eea;
    color: white;
  }
  
  &:active {
    transform: scale(0.98);
  }
}

.test-content {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.text-samples {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sample-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sample-label {
  font-size: 14px;
  font-weight: 600;
  color: #666;
}

.sample-text {
  font-size: 16px;
  color: #333;
  line-height: 1.4;
}

.actions {
  display: flex;
  gap: 12px;
}

.action-btn {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #e8e8e8;
  border-radius: 8px;
  background: white;
  color: #333;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.3s ease;
  
  &.primary {
    border-color: #667eea;
    background: #667eea;
    color: white;
  }
  
  &:active {
    transform: scale(0.98);
  }
}

@media screen and (max-width: 375px) {
  .test-container {
    padding: 16px;
  }
  
  .title {
    font-size: 20px;
  }
  
  .section-title {
    font-size: 16px;
  }
  
  .lang-btn, .action-btn {
    font-size: 14px;
    padding: 10px 14px;
  }
}
</style> 