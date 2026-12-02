<template>
  <view class="modal-overlay" v-if="visible" @click="handleOverlayClick">
    <view class="modal-content" @click.stop>
      <!-- 顶部标题和关闭按钮 -->
      <view class="modal-header">
        <text class="modal-title">{{ t('importantTips.title') }}</text>
        <view class="close-btn" @click="handleClose">
          <text class="close-icon iconfont icon-close"></text>
        </view>
      </view>

      <!-- 动画内容区域 -->
      <view class="animation-container">
        <c-lottie
          v-if="currentAnimationPath && isAnimationReady"
          :src="currentAnimationPath"
          :height="'50vh'"
          :autoPlay="true"
          :loop="true"
          :renderer="rendererType"
          @complete="onAnimationComplete"
          @dataReady="onDataReady"
          @dataFailed="onDataFailed"
          ref="lottieRef"
        />
        <view v-else class="animation-placeholder">
          <view class="loading-spinner"></view>
          <text class="placeholder-text">{{ animationLoadingText }}</text>
        </view>
      </view>

      <!-- 步骤说明文字 -->
      <view class="tips-content">
        <text class="tips-title">{{ currentStepTitle }}</text>
        <text class="tips-description">{{ currentStepDescription }}</text>
      </view>

      <!-- 底部导航 -->
      <view class="bottom-navigation">
        <!-- 步骤指示器 -->
        <view class="step-indicators">
          <view 
            v-for="(step, index) in totalSteps" 
            :key="index"
            class="step-dot"
            :class="{ active: currentStep === index }"
          ></view>
        </view>
        
        <!-- 下一步按钮 -->
        <view class="next-btn" @click="handleNextStep">
          <text class="next-btn-text">{{ nextButtonText }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import { readFileContentOnIOS } from '@/utils/loadAnimation.js'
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
const currentStep = ref(0)
const totalSteps = 4
const animationLoaded = ref(false)
const isAnimationReady = ref(false)
const animationLoadingText = ref('')
const lottieRef = ref(null)


// iOS图片路径修复方法
const fixIosImagePaths = async (animPath) => {
  try {
    console.log('开始修复iOS图片路径', animPath)
    const anim = await readFileContentOnIOS(animPath)
    console.log('原始动画数据:', anim)
    
    // 获取动画数据中的assets
    const assets = anim.assets
    if (!assets) {
      console.log('没有找到assets，跳过路径修复')
      return
    }
    
    // 遍历所有assets，修复图片路径
    assets.forEach((asset, index) => {
      if (asset.u && asset.p) {
        const originalPrefix = asset.u
        const fileName = asset.p
        
        // 构建静态路径
        const staticPath = `/static/${originalPrefix}${fileName}`
        
        // 转换为iOS真实路径
        let iosRealPath
        // #ifdef APP-PLUS
        iosRealPath = plus.io.convertLocalFileSystemURL(staticPath)
        // #endif
        
        // #ifdef H5
        iosRealPath = staticPath
        // #endif
        
        // 更新asset路径
        asset.u = ''
        asset.p = iosRealPath
        
        console.log(`修复图片路径 ${index}: ${originalPrefix}${fileName} -> ${iosRealPath}`)
      }
    })
    
    console.log('iOS图片路径修复完成')
    
  } catch (error) {
    console.error('修复iOS图片路径失败:', error)
  }
}

// 检测iOS设备
const isIOS = computed(() => {
  // #ifdef H5
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
  // #endif
  
  // #ifdef APP-PLUS
  return plus.os.name === 'iOS'
  // #endif
  
  return false
})

// 检测Safari浏览器
const isSafari = computed(() => {
  // #ifdef H5
  return /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent)
  // #endif
  
  // #ifdef APP-PLUS
  return false // App环境中不使用Safari检测
  // #endif
  
  return false
})

// 检测iOS Safari
const isIOSSafari = computed(() => {
  return isIOS.value && isSafari.value
})

// 根据设备类型选择渲染器
const rendererType = computed(() => {
  // iOS Safari使用SVG渲染器，性能更好
  if (isIOSSafari.value) {
    return 'svg'
  }
  // 其他iOS设备也使用SVG
  if (isIOS.value) {
    return 'svg'
  }
  // 其他设备使用Canvas
  return 'canvas'
})

// 获取语言对应的图片目录
const getLanguageImageDir = () => {
  const locale = getLocale()
  if (locale === 'zh-CN') {
    return 'zh'
  } else {
    return 'en'
  }
}

const language = getLanguageImageDir()

// 步骤配置
const stepsConfig = computed(() => [
  // 区分ios和其他  ios访问  xxx_base64.json，其他访问 xxx.json
  {
    title: t('importantTips.step1Title'),
    description: t('importantTips.step1Description'),
    animation: isIOS.value ? `/static/step/1_${language}_base64.json` : `/static/step/1_${language}.json`
  },
  {
    title: t('importantTips.step2Title'),
    description: t('importantTips.step2Description'),
    animation: isIOS.value ? `/static/step/2_${language}_base64.json` : `/static/step/2_${language}.json`
  },
  {
    title: t('importantTips.step3Title'),
    description: t('importantTips.step3Description'),
    animation: isIOS.value ? `/static/step/3_${language}_base64.json` : `/static/step/3_${language}.json`
  },
  {
    title: t('importantTips.step4Title'),
    description: t('importantTips.step4Description'),
    animation: isIOS.value ? `/static/step/4_${language}_base64.json` : `/static/step/4_${language}.json`
  }
])

// 计算属性
const currentStepAnimation = computed(() => {
  return stepsConfig.value[currentStep.value]?.animation || ''
})

// 当前步骤的动画路径
const currentAnimationPath = ref('')

// 监听当前步骤变化
watch(() => currentStep.value, async (newStep) => {
  if (newStep >= 0 && newStep < totalSteps) {
    const newAnimationPath = stepsConfig.value[newStep]?.animation || ''
    currentAnimationPath.value = newAnimationPath
    
    // 重置动画状态
    isAnimationReady.value = false
    animationLoaded.value = false
    animationLoadingText.value = t('common.loading')
    
    // 延迟初始化动画，确保DOM已渲染
    await nextTick()
    setTimeout(() => {
      isAnimationReady.value = true
    }, 100)
  }
}, { immediate: true })

const currentStepTitle = computed(() => {
  return stepsConfig.value[currentStep.value]?.title || ''
})

const currentStepDescription = computed(() => {
  return stepsConfig.value[currentStep.value]?.description || ''
})

// 动画事件处理方法
const onDataReady = () => {
  console.log('动画数据准备完成')
  animationLoaded.value = true
  animationLoadingText.value = ''
  
  // iOS设备特殊处理
  // if (isIOS.value && lottieRef.value) {
  //   console.log('检测到iOS设备，开始修复图片路径')
  //   fixIosImagePaths(lottieRef.value.src)
  // }
}
const onAnimationComplete = () => {
  console.log('动画播放完成')
}

const onDataFailed = (error) => {
  console.error('动画数据加载失败:', error)
  animationLoadingText.value = '动画加载失败'
}

// 销毁动画方法
const destroyAnimation = () => {
  try {
    if (lottieRef.value) {
      console.log('销毁动画实例')
      // 停止动画
      if (lottieRef.value.pause) {
        lottieRef.value.pause()
      }
      // 销毁动画
      if (lottieRef.value.destroy) {
        lottieRef.value.destroy()
      }
      lottieRef.value = null
    }
    
    // 重置状态
    animationLoaded.value = false
    isAnimationReady.value = false
    animationLoadingText.value = ''
    
  } catch (error) {
    console.error('销毁动画失败:', error)
  }
}

const nextButtonText = computed(() => {
  return currentStep.value === totalSteps - 1 ? t('importantTips.gotIt') : t('importantTips.nextStep')
})

// 事件处理
const handleClose = () => {
  // 销毁动画
  destroyAnimation()
  emit('close')
}

const handleOverlayClick = () => {
  handleClose()
}

const handleNextStep = () => {
  if (currentStep.value < totalSteps - 1) {
    currentStep.value++
  } else {
    handleClose()
  }
}

// 监听visible变化，重置步骤
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    currentStep.value = 0
    animationLoaded.value = false
    isAnimationReady.value = false
    animationLoadingText.value = t('common.loading')
    
    // 延迟初始化动画
    await nextTick()
    setTimeout(() => {
      isAnimationReady.value = true
    }, 200)
  } else {
    // 关闭组件时销毁动画
    destroyAnimation()
  }
})

// 组件挂载时的初始化
onMounted(() => {
  // iOS设备特殊处理
  if (isIOS.value) {
    console.log('检测到iOS设备，使用SVG渲染器')
  }
  
  // 测试路径转换
  // #ifdef APP-PLUS
  try {
    const realPath = plus.io.convertLocalFileSystemURL("/static/step/1_en.json");
    console.log('转换后的真实路径:', realPath);
  } catch (error) {
    console.error('路径转换失败:', error);
  }
  // #endif
})

// 组件卸载时的清理
onUnmounted(() => {
  // 确保动画被销毁
  destroyAnimation()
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
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(4vh, 2rem);
  
  /* 移动端设备特殊处理 */
  /* #ifdef H5 */
  @media screen and (max-width: 768px) {
    align-items: center;
    justify-content: center;
    padding: max(4vh, 2rem);
  }
  /* #endif */
  
  /* #ifdef APP-PLUS */
  align-items: center;
  justify-content: center;
  /* #endif */
}

.modal-content {
  background: white;
  border-radius: max(1vh, 0.5rem);  
  width: 100%;
  max-width: max(90vw, 24rem);
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  
  /* 移动端设备居中显示 */
  /* #ifdef H5 */
  @media screen and (max-width: 768px) {
    margin: 0;
    max-width: calc(100vw - 2rem);
    max-height: calc(100vh - 2rem);
    transform: translateY(0);
  }
  /* #endif */
  
  /* #ifdef APP-PLUS */
  margin: 0;
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 2rem);
  transform: translateY(0);
  /* #endif */
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(1vh, 0.5rem) max(3vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
}

.modal-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
  color: #1a1a1a;
}

.close-btn {
  width: max(6vw, 2rem);
  height: max(6vw, 2rem);
  border-radius: 50%;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.2s ease;
  
  &:active {
    background: #e0e0e0;
  }
}

.close-icon {
  font-size: max(3vw, 1rem);
  color: #666;
  font-weight: bold;
}

.animation-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(2vh, 1rem);
  min-height: max(40vh, 12rem);
  
  /* iOS设备特殊优化 */
  /* #ifdef H5 */
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  -webkit-perspective: 1000px;
  perspective: 1000px;
  /* #endif */
}

.animation-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: max(1vh, 0.5rem);
  gap: 1rem;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 2px solid #f0f0f0;
  border-top: 2px solid #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 0.5rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.placeholder-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  text-align: center;
}

.placeholder-text {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

.tips-content {
  padding: 0 max(3vw, 1.5rem);
  text-align: center;
}

.tips-title {
  font-size: max(3vw, 1rem);
  font-weight: 600;
  color: #1a1a1a;
  display: block;
  margin-bottom: max(1vh, 0.5rem);
  line-height: 1.4;
}

.tips-description {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.5;
  display: block;
}

.bottom-navigation {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(1vh, 0.5rem) max(3vw, 1.5rem);
  border-top: 1px solid #f0f0f0;
}

.step-indicators {
  display: flex;
  gap: max(1vw, 0.5rem);
}

.step-dot {
  width: max(2vw, 0.75rem);
  height: max(2vw, 0.75rem);
  border-radius: 50%;
  background: #e0e0e0;
  transition: background-color 0.3s ease;
  
  &.active {
    background: #667eea;
  }
}

.next-btn {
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

.next-btn-text {
  font-size: max(2.5vw, 0.875rem);
  font-weight: 500;
}

/* 响应式设计 */
@media screen and (max-width: 768px) {
  .modal-overlay {
    padding: 0.5rem;
    align-items: center;
    justify-content: center;
  }
  
  .modal-content {
    max-width: calc(100vw - 1rem);
    max-height: calc(100vh - 1rem);
    margin: 0;
    transform: translateY(0);
  }
  
  .modal-header {
    padding: 0.5rem 1rem;
  }
  
  .tips-content {
    padding: 0.75rem 1rem;
  }
  
  .bottom-navigation {
    padding: 0.5rem 1rem;
  }
  
  .animation-container {
    min-height: 40vh;
  }
}

@media screen and (max-width: 350px) {
  .modal-content {
    max-width: calc(100vw - 0.5rem);
  }
  
  .modal-header {
    padding: 0.5rem 0.75rem;
  }
  
  .tips-content {
    padding: 0.5rem 0.75rem;
  }
  
  .bottom-navigation {
    padding: 0.5rem 0.75rem;
  }
}

@media screen and (max-height: 600px) {
  .modal-content {
    max-height: calc(100vh - 1rem);
  }
  
  .animation-container {
    min-height: 30vh;
  }
}
</style> 