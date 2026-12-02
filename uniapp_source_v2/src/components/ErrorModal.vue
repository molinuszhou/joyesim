<template>
  <view v-if="visible" class="error-modal-mask">
    <view class="error-modal-full">
      <!-- 头部 -->
      <view class="error-header">
        <text class="error-title">{{ t('error.title') }}</text>
        <view class="error-close-btn" @click="$emit('close')">
          <span class="close-icon iconfont icon-close"></span>
        </view>
      </view>
      
      <!-- 内容 -->
      <view class="error-content">
        <text class="error-message">{{ message }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>

import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"

const props = defineProps({
  visible: Boolean,
  message: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close'])
</script>

<style scoped lang="scss">
.error-modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.35);
  z-index: 999999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.error-modal-full {
  width: 90vw;
  max-width: 400px;
  background: #fff;
  border-radius: 1rem;
  overflow: hidden;
  box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.15);
}

.error-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 1.5rem;
  background: #ffebee;
  border-bottom: 1px solid #ffcdd2;
}

.error-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #d32f2f;
}

.error-close-btn {
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: background 0.2s;
}

.error-close-btn:hover {
  background: rgba(211, 47, 47, 0.1);
}

.close-icon {
  font-size: 1.5rem;
  color: #d32f2f;
  font-weight: 300;
}

.error-content {
  padding: 1.5rem;
  text-align: center;
}

.error-message {
  font-size: 1rem;
  color: #d32f2f;
  line-height: 1.5;
}

@media (max-width: 600px) {
  .error-modal-full {
    width: 95vw;
  }
}
</style> 