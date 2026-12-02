<template>
  <view v-if="visible" class="device-modal-mask">
    <view class="device-modal-full">
      <!-- 头部 -->
      <view class="modal-header">
        <text class="modal-title">{{ t('device.compatibility') }}</text>
        <view class="modal-close-btn" @click="$emit('close')">
          <span class="close-icon">×</span>
        </view>
      </view>
      
      <!-- 内容 -->
      <view class="modal-content">
        <text class="main-question">{{ t('device.whichDevicesSupport') }}</text>
        
        <view class="compatibility-conditions">
          <text class="conditions-title">{{ t('device.airaloConditions') }}</text>
          <view class="conditions-list">
            <view class="condition-item">
              <span class="bullet">•</span>
              <text>{{ t('device.mustSupportEsim') }}</text>
            </view>
            <view class="condition-item">
              <span class="bullet">•</span>
              <text>{{ t('device.cannotBeLocked') }}</text>
            </view>
            <view class="condition-item">
              <span class="bullet">•</span>
              <text>{{ t('device.cannotBeJailbroken') }}</text>
            </view>
          </view>
        </view>
        
        <view class="compatibility-notes">
          <text>{{ t('device.compatibilityNotes') }}</text>
        </view>
        
        <view class="supported-devices">
          <text class="devices-title">{{ t('device.supportedDevicesAsOf') }}</text>
          
          <view v-if="isLoading" class="device-category">
            <text class="category-subtitle">{{ t('common.loading') || '加载中…' }}</text>
          </view>
          <view v-else-if="errorMessage" class="device-category">
            <text class="category-subtitle">{{ errorMessage }}</text>
          </view>
          <view v-else>
            <view v-for="group in brandGroups" :key="group.brand" class="device-category">
              <text class="category-title">{{ group.brand }}</text>
              <view class="device-list">
                <text v-for="item in group.items" :key="item.id" class="device-item">{{ item.name }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 底部按钮 -->
      <view class="modal-footer">
        <button class="accept-btn" @click="$emit('accept')">{{ t('device.readAndAccept') }}</button>
      </view>
    </view>
  </view>
</template>

<script setup>

import { t } from '@/utils/i18n.js'
import { ref, watch, computed } from 'vue'
import { getCompatibleDevicesLite } from '@/api/esim.js'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'accept'])

const isLoading = ref(false)
const errorMessage = ref('')
const rawDevices = ref([])

const brandGroups = computed(() => {
  // 将接口返回的数据按 brand 分组
  const groupsMap = {}
  for (const item of rawDevices.value) {
    const brand = item.brand || 'Other'
    if (!groupsMap[brand]) groupsMap[brand] = []
    groupsMap[brand].push(item)
  }
  return Object.keys(groupsMap).sort().map(brand => ({ brand, items: groupsMap[brand] }))
})

const fetchDevices = async () => {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const res = await getCompatibleDevicesLite()
    if (res && res.success) {
      // 接口返回类似图片所示的数组，直接保存
      let result = res.data.data
      rawDevices.value = Array.isArray(result) ? result : (result?.items || [])
    } else {
      errorMessage.value = res?.message || t('error.requestFailed')
    }
  } catch (e) {
    errorMessage.value = t('error.networkError')
  } finally {
    isLoading.value = false
  }
}

watch(() => props.visible, (val) => {
  if (val) {
    fetchDevices()
  }
}, { immediate: true })
</script>

<style scoped lang="scss">
.device-modal-mask {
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

.device-modal-full {
  width: 90vw;
  max-width: 500px;
  background: #fff;
  border-radius: 1rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 80vh;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid #eee;
}

.modal-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #333;
}

.modal-close-btn {
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: background 0.2s;
}

.modal-close-btn:hover {
  background: #f5f5f5;
}

.close-icon {
  font-size: 1.5rem;
  color: #666;
  font-weight: 300;
}

.modal-content {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

.main-question {
  font-size: 1.3rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 1.5rem;
}

.compatibility-conditions {
  margin-bottom: 1.5rem;
}

.conditions-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 1rem;
}

.conditions-list {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.condition-item {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.bullet {
  color: #007bff;
  font-size: 1.2rem;
  line-height: 1.4;
  margin-top: 0.1rem;
}

.condition-item text {
  font-size: 0.95rem;
  color: #333;
  line-height: 1.4;
  flex: 1;
}

.compatibility-notes {
  background: #f8f9fa;
  border-radius: 0.8rem;
  padding: 1rem;
  margin-bottom: 1.5rem;
}

.compatibility-notes text {
  font-size: 0.9rem;
  color: #666;
  line-height: 1.5;
}

.supported-devices {
  margin-bottom: 1rem;
}

.devices-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 1rem;
}

.device-category {
  margin-bottom: 1rem;
}

.category-title {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 0.5rem;
}

.category-subtitle {
  font-size: 0.9rem;
  color: #666;
  display: block;
  margin-bottom: 0.8rem;
}

.device-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.device-item {
  font-size: 0.9rem;
  color: #333;
  padding: 0.3rem 0;
}

.modal-footer {
  padding: 0.7rem 1rem;
  border-top: 1px solid #eee;
}

.accept-btn {
  width: 70%;
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 0.5rem;
  padding: 0rem 1rem;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

@media (max-width: 600px) {
  .device-modal-full {
    width: 95vw;
    max-height: 90vh;
  }
}
</style> 