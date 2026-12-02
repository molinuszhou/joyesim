<template>
  <view class="modal-overlay-step" v-if="visible" @click="handleOverlayClick">
    <view class="modal-content-step" @click.stop>
      <!-- 顶部导航 -->
      <view class="modal-header-step">
        <view class="header-left" @click="handleClose">
          <text class="back-icon iconfont icon-arrowleft"></text>
        </view>
        <text class="header-title">{{ t('iosInstall.showStepByStepGuide') }}</text>
        <view class="header-right">
          <text class="close-icon iconfont icon-close" @click="handleClose"></text>
        </view>
      </view>

      <!-- 滚动容器 -->
      <scroll-view 
        class="scroll-container"
        scroll-y="true"
        :scroll-top="scrollTop"
        @scroll="handleScroll"
      >
        <!-- 步骤内容 -->
        <view 
          v-for="step in totalSteps" 
          :key="step"
          class="step-section"
          :id="`step-${step}`"
        >
          <!-- 步骤标题 -->
          <view class="step-header">
            <text class="step-number">{{ step }}</text>
            <text class="step-title">{{ getStepTitle(step) }}</text>
          </view>

          <!-- 动画容器 -->
          <view class="animation-container">
            <c-lottie
              :src="getAnimationData(step)"
              :autoPlay="true"
              :loop="true"
              :height="'50vh'"
              @complete="handleAnimationComplete"
              @dataReady="handleDataReady"
              @dataFailed="handleAnimationError"
              :ref="(el) => setLottieRef(step, el)"
            />
          </view>

          <!-- 步骤说明 -->
          <view class="step-description">
            <text class="step-text">{{ getStepDescription(step) }}</text>
          </view>
        </view>
      </scroll-view>

      <!-- 加载状态 -->
      <view v-if="loading" class="loading-container">
        <view class="loading-spinner"></view>
        <text class="loading-text">{{ t('common.loading') }}</text>
      </view>

      <!-- 错误状态 -->
      <view v-if="error" class="error-container">
        <text class="error-icon">⚠</text>
        <text class="error-text">{{ error }}</text>
        <view class="retry-btn" @click="retryLoad">
          <text class="retry-text">{{ t('common.retry') }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['close'])

// 响应式数据
const loading = ref(true)
const error = ref('')
const totalSteps = 9
const scrollTop = ref(0)

// 收集各步骤的 lottie 引用，用于销毁
const lottieRefs = ref({})
const setLottieRef = (step, el) => {
  if (el) {
    lottieRefs.value[step] = el
  }
}
const destroyAllLotties = () => {
  try {
    Object.values(lottieRefs.value).forEach((inst) => {
      if (inst && typeof inst.call === 'function') {
        inst.call('destroy')
      }
    })
  } catch (e) {}
  lottieRefs.value = {}
}


// iOS 检测（与 ImportantTipsModal 保持一致）
const isIOS = computed(() => {
  // #ifdef H5
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
  // #endif
  
  // #ifdef APP-PLUS
  return plus.os.name === 'iOS'
  // #endif
  
  return false
})

// 获取步骤标题
const getStepTitle = (step) => {
  return t(`stepGuide.step${step}.title`)
}

// 获取步骤描述
const getStepDescription = (step) => {
  return t(`stepGuide.step${step}.description`)
}

// 根据步骤和语言获取动画数据（iOS 加载 *_base64.json，其他加载原始 .json）
const getAnimationData = (step) => {
  const locale = getLocale()
  const langSuffix = locale === 'zh-CN' ? 'zh' : 'en'
  const base64Suffix = isIOS.value ? '_base64' : ''
  
  // 前5步使用install_esim_qr文件
  if (step <= 5) {
    return `static/install/install_esim_qr_${step}_${langSuffix}${base64Suffix}.json`
  } else {
    // 后4步使用access_mobile_data文件
    const stepIndex = step - 5
    return `static/install/access_mobile_data_${stepIndex}_${langSuffix}${base64Suffix}.json`
  }
}

// 事件处理
const handleClose = () => {
  destroyAllLotties()
  emit('close')
}

const handleOverlayClick = () => {
  handleClose()
}

const handleAnimationComplete = () => {
  loading.value = false
  error.value = ''
}

const handleDataReady = () => {
  loading.value = false
  error.value = ''
}

const handleAnimationError = (err) => {
  loading.value = false
  error.value = t('error.network')
}

const retryLoad = () => {
  loading.value = true
  error.value = ''
}

// 滚动处理
const handleScroll = (event) => {
  // 可以在这里添加滚动相关的逻辑
}

// 监听visible变化
watch(() => props.visible, (newVal, oldVal) => {
  if (newVal) {
    loading.value = true
    error.value = ''
    scrollTop.value = 0 // 重置滚动位置
  } else if (oldVal && !newVal) {
    // 可见 -> 不可见，确保销毁动画
    destroyAllLotties()
  }
})
</script>

<style lang="scss" scoped>
.modal-overlay-step {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  // align-items: flex-end;
  /* 为iPhone状态栏预留空间 */
  // padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
}

.modal-content-step {
  background: white;
  width: 100%;
  // max-height: 90vh;
  overflow-y: auto;
  /* iOS Safari滚动优化 */
  -webkit-overflow-scrolling: touch;
  // padding-bottom: max(10vh, 5rem);
  scroll-behavior: smooth;
  display: flex;
  flex-direction: column;
  // border-radius: max(2vh, 1rem) max(2vh, 1rem) 0 0;
  overflow: hidden;
}

.modal-header-step {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(0.5vh, 0.25rem) max(4vw, 1.5rem);
  background: white;
  color: #1a1a1a;
  margin-top: env(safe-area-inset-top, 0);
}

.header-left, .header-right {
  display: flex;
  align-items: center;
}

.back-icon, .close-icon {
  font-size: max(4vw, 1.5rem);
  font-weight: bold;
  cursor: pointer;
  color: #666;
  
  &:active {
    color: #333;
  }
}

.header-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
  flex: 1;
  text-align: center;
}



.scroll-container {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch; /* 优化移动端滚动 */
}

.step-section {
  padding: max(3vh, 1.5rem) max(4vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
  background: white;
}

.step-header {
  display: flex;
  align-items: center;
  margin-bottom: max(2vh, 1rem);
  padding-bottom: max(2vh, 1rem);
  border-bottom: 1px solid #f0f0f0;
}

.step-number {
  font-size: max(3vw, 1rem);
  font-weight: 600;
  color: #667eea;
  margin-right: max(1vw, 0.5rem);
}

.step-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
  color: #1a1a1a;
  line-height: 1.3;
}

.animation-container {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  height: max(50vh, 300px);
  margin: max(2vh, 1rem) 0;
}

.step-description {
  padding-top: max(2vh, 1rem);
  background: white;
  flex-shrink: 0;
}

.step-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.5;
}



.loading-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: max(2vh, 1rem);
  z-index: 10;
}

.loading-spinner {
  width: max(8vw, 3rem);
  height: max(8vw, 3rem);
  border: 3px solid #f3f3f3;
  border-top: 3px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

.error-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: max(2vh, 1rem);
  z-index: 10;
  text-align: center;
  padding: max(4vh, 2rem);
}

.error-icon {
  font-size: max(8vw, 3rem);
  color: #ff6b35;
}

.error-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.4;
}

.retry-btn {
  background: linear-gradient(135deg, #667eea8a, #764ba2);
  color: white;
  padding: max(1.5vh, 0.75rem) max(4vw, 2rem);
  border-radius: max(1vh, 0.5rem);
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.retry-text {
  font-size: max(2.5vw, 0.875rem);
  font-weight: 500;
}

/* 响应式设计 */
@media screen and (max-width: 350px) {
  .modal-content-step {
    height: 95vh;
  }
  
  .modal-header-step {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
}

@media screen and (max-height: 700px) {
  .modal-content-step {
    height: 95vh;
  }
}
</style> 