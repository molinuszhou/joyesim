<template>
  <view v-if="visible" class="success-notification-overlay" @click="handleClose">
    <view class="success-notification" @click.stop>
      <view class="notification-header">
        <text class="notification-title">{{ title }}</text>
        <text class="close-icon" @click="handleClose">×</text>
      </view>
      <view class="notification-separator"></view>
      <view class="notification-content">
        <text class="notification-message">{{ message }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '成功'
  },
  message: {
    type: String,
    default: ''
  },
  duration: {
    type: Number,
    default: 3000
  }
})

const emit = defineEmits(['close'])

const handleClose = () => {
  emit('close')
}

// 自动关闭
watch(() => props.visible, (newVal) => {
  if (newVal && props.duration > 0) {
    setTimeout(() => {
      handleClose()
    }, props.duration)
  }
})
</script>

<style lang="scss" scoped>
.success-notification-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 27, 63, 0.8);
  z-index: 5000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.success-notification {
  background: #f0f9f0;
  border: 1px solid #0f1b3f;
  border-radius: max(1vh, 0.5rem);
  max-width: max(80vw, 20rem);
  width: 90%;
  overflow: hidden;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(2vh, 1rem) max(3vw, 1.5rem);
}

.notification-title {
  font-size: max(3vw, 1rem);
  font-weight: 600;
  color: #2d5a2d;
}

.close-icon {
  font-size: max(4vw, 1.5rem);
  color: #666;
  cursor: pointer;
  font-weight: bold;
  
  &:active {
    color: #333;
  }
}

.notification-separator {
  height: 1px;
  background: #e0e0e0;
  margin: 0 max(3vw, 1.5rem);
}

.notification-content {
  padding: max(2vh, 1rem) max(3vw, 1.5rem);
}

.notification-message {
  font-size: max(2.5vw, 0.875rem);
  color: #2d5a2d;
  line-height: 1.4;
}
</style> 