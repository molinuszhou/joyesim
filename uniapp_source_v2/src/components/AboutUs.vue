<template>
  <view class="about-us-container">
    <!-- 关于我们内容 -->
    <view class="about-content">
      <!-- 公司信息卡片 -->
      <view class="info-card">
        <view class="card-header">
          <text class="card-title">{{ t('aboutUs.aboutUs') }}</text>
        </view>
        
        <!-- 公司名称 -->
        <view class="info-section">
          <text class="info-label">{{ t('aboutUs.companyName') }}</text>
          <text class="info-value">{{ t('aboutUs.companyNameValue') }}</text>
        </view>
        
        <!-- 公司电话 -->
        <!-- <view class="info-section">
          <text class="info-label">{{ t('aboutUs.companyPhone') }}</text>
          <text class="info-value">{{ t('aboutUs.companyPhoneValue') }}</text>
        </view> -->
        
        <!-- 公司邮箱 -->
        <view class="info-section">
          <text class="info-label">{{ t('aboutUs.companyEmail') }}</text>
          <text class="info-value">{{ t('aboutUs.companyEmailValue') }}</text>
        </view>
      </view>
      <!-- 公司地址卡片 -->
      <view class="info-card">
        <view class="card-header">
          <text class="card-title">{{ t('aboutUs.companyAddress') }}</text>
        </view>
        
        <!-- 地址信息 -->
        <view class="info-section address-section">
          <text class="info-value address-text">{{ t('aboutUs.addressValue') }}</text>
        </view>
      </view>
      <!-- 技术支持卡片 -->
      <view class="info-card">
        <view class="card-header">
          <text class="card-title">{{ t('aboutUs.technicalSupport') }}</text>
        </view>
        
        <!-- 联系人 -->
        <view class="info-section">
          <text class="info-label">{{ t('aboutUs.contactPerson') }}</text>
          <text class="info-value">{{ t('aboutUs.contactPersonValue') }}</text>
        </view>
        
        <!-- 电话 -->
        <!-- <view class="info-section">
          <text class="info-label">{{ t('aboutUs.phone') }}</text>
          <text class="info-value">{{ t('aboutUs.phoneValue') }}</text>
        </view> -->
        
        <!-- 邮箱 -->
        <view class="info-section">
          <text class="info-label">{{ t('aboutUs.email') }}</text>
          <text class="info-value">{{ t('aboutUs.emailValue') }}</text>
        </view>
      </view>

    </view>

    <!-- 底部版权信息 -->
    <view class="footer-section">
      <text class="copyright-text">{{ t('aboutUs.copyright') }}</text>
      <text class="slogan-text">{{ t('aboutUs.slogan') }}</text>
    </view>
  </view>
</template>

<script setup>
import { t } from '@/utils/i18n.js'
</script>

<style lang="scss" scoped>
.about-us-container {
  min-height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
}

.about-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
}

.info-card {
  background: white;
  border-radius: 0.5rem;
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.05);
  padding: max(2vh, 1.25rem) max(3vw, 1.5rem);
  margin-bottom: max(1vh, 0.5rem);
}

.card-header {
  margin-bottom: max(1.5vh, 1rem);
  padding-bottom: max(0.5vh, 0.5rem);
  border-bottom: 0.0625rem solid #f0f0f0;
}

.card-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a1a1a;
  line-height: 1.4;
}

.info-section {
  display: flex;
  flex-direction: column;
  margin-bottom: max(1vh, 0.75rem);
  
  &:last-child {
    margin-bottom: 0;
  }
}

.info-label {
  font-size: 0.875rem;
  color: #666;
  margin-bottom: max(0.25vh, 0.25rem);
  font-weight: 500;
}

.info-value {
  font-size: 1rem;
  color: #1a1a1a;
  line-height: 1.5;
  word-break: break-all;
}

.address-section {
  .address-text {
    line-height: 1.6;
    white-space: pre-line;
  }
}

.footer-section {
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%); // 主题色渐变
  border-radius: 0.5rem;
  padding: max(2vh, 1.5rem) max(3vw, 1.5rem);
  text-align: center;
  margin-top: max(1vh, 0.5rem);
  box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.1);
}

.copyright-text {
  display: block;
  font-size: 0.875rem;
  color: #fff;
  margin-bottom: max(0.5vh, 0.5rem);
  line-height: 1.4;
}

.slogan-text {
  display: block;
  font-size: 1rem;
  color: #fff;
  font-weight: 500;
  line-height: 1.4;
}

// 响应式设计 - 小屏幕设备
@media screen and (max-width: 21.875rem) {
  
  .info-card {
    padding: 1rem 1.25rem;
    margin-bottom: 0.5rem;
  }
  
  .card-header {
    margin-bottom: 0.75rem;
  }
  
  .card-title {
    font-size: 1rem;
  }
  
  .info-section {
    margin-bottom: 0.5rem;
  }
  
  .info-label {
    font-size: 0.8rem;
  }
  
  .info-value {
    font-size: 0.9rem;
  }
  
  .footer-section {
    padding: 1.25rem 1.25rem;
  }
  
  .copyright-text {
    font-size: 0.8rem;
  }
  
  .slogan-text {
    font-size: 0.9rem;
  }
}

// 响应式设计 - 中等屏幕设备
@media screen and (min-width: 21.875rem) and (max-width: 31.25rem) {
  .info-card {
    padding: 1.25rem 1.5rem;
  }
  
  .card-title {
    font-size: 1.05rem;
  }
  
  .info-value {
    font-size: 0.95rem;
  }
}

// 响应式设计 - 大屏幕设备
@media screen and (min-width: 31.25rem) {
  .info-card {
    padding: 1.5rem 2rem;
  }
  
  .card-title {
    font-size: 1.15rem;
  }
  
  .info-value {
    font-size: 1.05rem;
  }
}

// 深色模式支持
@media (prefers-color-scheme: dark) {
  .about-us-container {
    background: #1a1a1a;
  }
  
  .info-card {
    background: #2d2d2d;
    box-shadow: 0 0.125rem 0.5rem rgba(0, 0, 0, 0.3);
  }
  
  .card-title {
    color: #fff;
  }
  
  .info-label {
    color: #aaa;
  }
  
  .info-value {
    color: #fff;
  }
  
  .card-header {
    border-bottom-color: #444;
  }
  
  .footer-section {
    background: #1a1a1a;
  }
}

// 高对比度模式支持
@media (prefers-contrast: high) {
  .info-card {
    border: 0.0625rem solid #000;
  }
  
  .card-title {
    color: #000;
    font-weight: 700;
  }
  
  .info-label {
    color: #000;
    font-weight: 600;
  }
  
  .info-value {
    color: #000;
  }
  
  .footer-section {
    background: #000;
    border: 0.125rem solid #fff;
  }
  
  .copyright-text,
  .slogan-text {
    color: #fff;
    font-weight: 600;
  }
}

// 减少动画模式支持
@media (prefers-reduced-motion: reduce) {
  .info-card {
    transition: none;
  }
}

// 打印模式支持
@media print {
  .about-us-container {
    background: #fff;
  }
  
  .info-card {
    background: #fff;
    box-shadow: none;
    border: 0.0625rem solid #000;
    break-inside: avoid;
  }
  
  .card-title {
    color: #000;
  }
  
  .info-label {
    color: #000;
  }
  
  .info-value {
    color: #000;
  }
  
  .footer-section {
    background: #f0f0f0;
    border: 0.0625rem solid #000;
  }
  
  .copyright-text,
  .slogan-text {
    color: #000;
  }
}
</style>
