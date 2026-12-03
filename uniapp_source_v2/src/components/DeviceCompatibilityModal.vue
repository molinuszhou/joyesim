<template>
  <view v-if="visible" class="device-modal-mask" :style="{ bottom: bottomInset }">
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
            <view class="condition-item">
              <span class="bullet">•</span>
              <text>{{ t('device.verifyOnDevice') }}</text>
            </view>
          </view>
        </view>

        <view class="compatibility-notes">
          <text>{{ t('device.compatibilityNotes') }}</text>
        </view>

        <view class="supported-devices">
          <text class="devices-title">{{ t('device.supportedDevicesAsOf', { date: snapshot.updatedDate }) }}</text>

          <view v-for="group in brandGroups" :key="group.brand" class="device-category">
            <text class="category-title">{{ group.brand }}</text>
            <view class="device-list">
              <view v-for="item in group.items" :key="item.name" class="device-item">
                <text>{{ item.name }}</text>
                <text v-if="item.notes" class="device-variant-note">{{ item.notes[currentLocale] || item.notes.en }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="compatibility-sources">
          <text class="devices-title">{{ t('device.officialSources') }}</text>
          <a v-for="source in snapshot.sources" :key="source.id" :href="source.url" class="source-link" rel="noopener noreferrer">{{ source.title }}</a>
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

import { t, currentLocale } from '@/utils/i18n.js'
import { computed } from 'vue'
import snapshot from '@/data/esim-compatible-devices.json'
import { useCheckoutBottomInset } from '@/utils/checkout-diagnostics.js'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'accept'])

const bottomInset = useCheckoutBottomInset()

const brandGroups = computed(() => {
  // Bundled, source-cited snapshot: stale backend data cannot overwrite its date.
  const groupsMap = {}
  for (const item of snapshot.devices) {
    const brand = item.brand || 'Other'
    if (!groupsMap[brand]) groupsMap[brand] = []
    groupsMap[brand].push(item)
  }
  return Object.keys(groupsMap).sort().map(brand => ({ brand, items: groupsMap[brand] }))
})

</script>

<style scoped lang="scss">
.device-modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: auto;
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
  max-height: calc(100% - 24px);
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
  min-height: 0;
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

.device-variant-note {
  display: block;
  color: #666;
  font-size: 0.8rem;
  line-height: 1.5;
  margin-top: 0.2rem;
}

.source-link {
  display: block;
  color: #667eea;
  font-size: 0.9rem;
  margin: 0.6rem 0;
  overflow-wrap: anywhere;
}

.modal-footer {
  padding: 0.7rem 1rem;
  flex-shrink: 0;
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
    max-height: calc(100% - 24px);
  }
}
</style>
