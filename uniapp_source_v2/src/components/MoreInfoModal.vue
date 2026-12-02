<template>
  <view class="modal-overlay-more-info" v-if="visible" @click="handleOverlayClick">
    <view class="modal-content" @click.stop>
      <!-- 顶部导航 -->
      <view class="modal-header">
        <text class="header-title">{{ t('moreInfo.title') }}</text>
        <view class="close-btn" @click="handleClose">
          <text class="close-icon iconfont icon-close"></text>
        </view>
      </view>

      <!-- 内容区域 -->
      <view class="content-section">
        <!-- 网络 -->
        <view class="info-item network-info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-signal"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.network') }}</text>
              <view class="network-list" :class="{ 'network-list-expanded': isNetworkExpanded }">
                <view class="info-text" v-for="coverage in productData.coverages" :key="coverage.code">
                  <view class="info-text" v-for="network in coverage.networks" :key="network.name">
                    <text class="network-text">{{ network.name }}</text>
                    <text class="network-badge">{{ formatNetworkType(network.types[0]) }}</text>
                  </view>
                </view>
              </view>
            </view>
          </view>
          <view class="info-right">
            <text class="info-detail-icon iconfont icon-shuoming"></text>
            <!-- 展开按钮 -->
            <view v-if="shouldShowExpandButton" class="network-expand-btn" @click="toggleNetworkExpand">
              <span class="iconfont" :class="isNetworkExpanded ? 'icon-arrow-up' : 'icon-arrow-down'"></span>
            </view>
          </view>
        </view>

        <!-- 套餐类型 -->
        <view class="info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-taocan"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.planType') }}</text>
              <text class="info-text">{{ pacakgeType }}</text>
            </view>
          </view>
          <view class="info-right">
            <text class="info-detail-icon iconfont icon-shuoming"></text>
          </view>
        </view>

        <!-- 有效性政策 -->
        <view class="info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-youxiaoxingshenhe"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.validityPolicy') }}</text>
              <text class="info-text">{{ t('moreInfo.validityPolicyDescription') }}</text>
            </view>
          </view>
        </view>

        <!-- IP 路由 -->
        <view class="info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-a-huaban1fuben16"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.ipRouting') }}</text>
              <text class="info-text">{{ t('moreInfo.no') }}</text>
            </view>
          </view>
          <view class="info-right">
            <text class="info-detail-icon iconfont icon-xinxi"></text>
          </view>
        </view>

        <!-- eKYC (身份验证) -->
        <view class="info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-shenfenyanzheng"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.eKYC') }}</text>
              <text class="info-text">{{ t('moreInfo.notRequired') }}</text>
            </view>
          </view>
        </view>

        <!-- 充值选项 -->
        <view class="info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-shiyongqingkuang"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.topupOptions') }}</text>
              <text class="info-text">{{ t('moreInfo.available') }}</text>
            </view>
          </view>
        </view>

        <!-- 其他信息 -->
        <view class="info-item">
          <view class="info-left">
            <text class="info-icon iconfont icon-shuoming"></text>
            <view class="info-content">
              <text class="info-label">{{ t('moreInfo.otherInfo') }}</text>
              <text class="info-text">{{ t('moreInfo.usCoverageDescription') }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { watch, ref, computed } from 'vue'
import { t } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
const pacakgeType = ref('')
const isNetworkExpanded = ref(false)

// 计算网络总数
const totalNetworkCount = computed(() => {
  if (!props.productData?.coverages) return 0
  return props.productData.coverages.reduce((total, coverage) => {
    return total + (coverage.networks?.length || 0)
  }, 0)
})

// 判断是否需要显示展开按钮
const shouldShowExpandButton = computed(() => {
  return totalNetworkCount.value > 8
})

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  productData: {
    type: Object,
    default: () => ({})
  },
})
watch(() => props.productData, (productData) => {
  if(productData?.operator?.countries?.length > 0){
    if(productData.text && productData.voice){
      pacakgeType.value = t('moreInfo.dataSmsVoice');
    }else if(productData.text){
      pacakgeType.value = t('moreInfo.smsOnly');
    }else if(productData.voice){
      pacakgeType.value = t('moreInfo.voiceOnly');
    }else if(productData.data){
      pacakgeType.value = t('moreInfo.dataOnly');
    }else{
      pacakgeType.value = t('moreInfo.unknown');
    }
  }
}, { immediate: true })
// Emits
const emit = defineEmits(['close'])

// 事件处理
const handleClose = () => {
  emit('close')
}

const handleOverlayClick = () => {
  handleClose()
}

const formatNetworkType = (type) => {
  // type可能包含双引号，删除双引号
  return type.replace(/"/g, '')
}

// 切换网络展开状态
const toggleNetworkExpand = () => {
  isNetworkExpanded.value = !isNetworkExpanded.value
}
</script>

<style lang="scss" scoped>
.modal-overlay-more-info {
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
  // padding: max(4vh, 2rem);
}

.modal-content {
  background: white;
  width: 90%;
  max-width: max(80vw, 20rem);
  max-height: 70vh;
  border-radius: max(1vh, 0.5rem);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
}

.header-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
  color: #1a1a1a;
}

.close-btn {
  width: max(8vw, 2rem);
  height: max(8vw, 2rem);
  border-radius: 50%;
  // background: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.95);
  }
}

.close-icon {
  font-size: max(4vw, 1.5rem);
  // color: white;
  font-weight: bold;
}

.content-section {
  padding: max(1vh, 0.5rem) max(4vw, 1.5rem);
  overflow-y: auto;
  flex: 1;
  
  /* 滚动性能优化 */
  -webkit-overflow-scrolling: touch;
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  
  /* 减少重绘和重排 */
  contain: layout style paint;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: max(1vh, 0.5rem) 0;
  border-bottom: 1px solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
  }
}

.info-left {
  display: flex;
  align-items: center; /* 改为center，使图标上下居中 */
  gap: max(2vw, 1rem);
  flex: 1;
}

.info-icon {
  font-size: max(4vw, 1.5rem);
  color: #666;
  flex-shrink: 0;
  /* 移除margin-top，让align-items: center生效 */
}

.info-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
}

.info-label {
  font-size: max(2.5vw, 0.875rem);
  font-weight: 600;
  color: #1a1a1a;
}

.info-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.4;
}

.network-text {
  margin-right: max(1vw, 0.5rem);
}

.network-badge {
  background: #666;
  color: white;
  font-size: max(1.5vw, 0.5rem);
  padding: max(0.25vh, 0.125rem) max(0.5vw, 0.25rem);
  border-radius: max(0.5vh, 0.25rem);
  display: inline-block;
}

.network-list {
  display: flex;
  flex-direction: column;
  gap: max(1vh, 0.5rem);
  flex: 1;
  max-height: 8rem; /* 默认最大高度，显示约8个网络项 */
  overflow: hidden;
  transition: max-height 0.3s ease;
  padding-right: 1.2rem; /* 为滚动条预留空间 */
}

.network-list-expanded {
  max-height: 20rem; /* 展开时的最大高度 */
  overflow-y: auto; /* 启用垂直滚动 */
  -webkit-overflow-scrolling: touch; /* iOS平滑滚动 */
  /* 自定义滚动条样式 */
  scrollbar-width: thin;
  scrollbar-color: #d0d0d0 #f0f0f0;
}

/* Webkit浏览器滚动条样式 */
.network-list-expanded::-webkit-scrollbar {
  width: 6px;
}

.network-list-expanded::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 3px;
  margin: 0.2rem 0;
}

.network-list-expanded::-webkit-scrollbar-thumb {
  background: #d0d0d0;
  border-radius: 3px;
  border: 1px solid #f0f0f0;
}

.network-list-expanded::-webkit-scrollbar-thumb:hover {
  background: #b0b0b0;
}

.network-expand-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  background: #f5f5f5;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.network-expand-btn:hover {
  background: #e0e0e0;
  transform: scale(1.05);
}

.network-expand-btn:active {
  transform: scale(0.95);
}

.network-expand-btn .iconfont {
  font-size: 0.8rem;
  color: #666;
  transition: transform 0.2s ease;
}

.info-right {
  flex-shrink: 0;
  margin-left: max(2vw, 1rem);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center; /* 与网络内容垂直居中对齐 */
  gap: 2.5rem;
}

/* 网络信息项的特殊样式，使icon-shuoming靠右展示 */
.network-info-item .info-right {
  align-items: flex-end; /* 使内容靠右对齐 */
}

.info-detail-icon {
  font-size: max(3vw, 1rem);
  color: #666;
  width: max(6vw, 1.5rem);
  height: max(6vw, 1.5rem);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* 响应式设计 */
@media screen and (max-width: 350px) {
  .modal-content {
    width: 95%;
    max-width: max(90vw, 18rem);
  }
  
  .modal-header {
    padding: max(1vh, 0.5rem) max(3vw, 1rem);
  }
  
  .content-section {
    padding: max(1vh, 0.5rem) max(3vw, 1rem);
  }
  
  .info-item {
    padding: max(1.5vh, 0.75rem) 0;
  }
  
  .info-left {
    gap: max(1.5vw, 0.75rem);
  }
  
  .network-list {
    max-height: 6rem;
    padding-right: 0.8rem;
  }
  
  .network-list-expanded {
    max-height: 15rem;
  }
  
  .network-expand-btn {
    width: 1.8rem;
    height: 1.8rem;
  }
  
  .network-expand-btn .iconfont {
    font-size: 0.7rem;
  }
  
  .info-right {
    gap: 0.3rem;
  }
  
  /* 移动端网络信息项的特殊样式 */
  .network-info-item .info-right {
    align-items: flex-end;
  }
}

@media screen and (max-height: 700px) {
  .modal-content {
    max-height: 75vh;
  }
  
  .info-item {
    padding: max(1.5vh, 0.75rem) 0;
  }
}
</style> 