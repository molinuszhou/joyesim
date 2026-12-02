<template>
  <view class="container">
    <view class="header">
      <text class="title">Lottie Web 测试</text>
    </view>
    
    <view class="test-section">
      <text class="section-title">动画测试</text>
      <view class="animation-container">
        <view 
          v-if="isReady"
          ref="lottieContainer"
          class="lottie-container"
        ></view>
        <view v-else class="loading">
          <text>加载中...</text>
        </view>
      </view>
    </view>
    
    <view class="controls">
      <button @click="playAnimation" class="control-btn">播放</button>
      <button @click="pauseAnimation" class="control-btn">暂停</button>
      <button @click="stopAnimation" class="control-btn">停止</button>
      <button @click="changeAnimation" class="control-btn">切换动画</button>
    </view>
    
    <view class="info">
      <text class="info-text">当前动画: {{ currentAnimation }}</text>
      <text class="info-text">渲染器: {{ rendererType }}</text>
      <text class="info-text">缓存状态: {{ animationDataCache.size }}/{{ animationFiles.length }} 已缓存</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import lottie from 'lottie-web'

// 响应式数据
const lottieContainer = ref(null)
const lottieInstance = ref(null)
const isReady = ref(false)
const currentAnimation = ref('1_en.json')
const rendererType = ref('svg')
const animationData = ref(null)

// 动画数据缓存
const animationDataCache = new Map()

// 动画文件列表
const animationFiles = [
  '/static/step/1_en.json',
  '/static/step/2_en.json',
  '/static/step/3_en.json',
  '/static/step/4_en.json'
]

let currentIndex = 0

// 加载动画数据
const loadAnimationData = async (path) => {
  // 检查缓存
  if (animationDataCache.has(path)) {
    return animationDataCache.get(path)
  }
  
  try {
    const response = await fetch(path)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    const data = await response.json()
    
    // 缓存数据
    animationDataCache.set(path, data)
    return data
  } catch (error) {
    console.error('加载动画数据失败:', error)
    return null
  }
}

// 初始化动画
const initAnimation = async () => {
  if (!lottieContainer.value) {
    return
  }
  
  // 销毁之前的实例
  if (lottieInstance.value) {
    lottieInstance.value.destroy()
    lottieInstance.value = null
  }
  
  try {
    // 加载动画数据
    const data = await loadAnimationData(animationFiles[currentIndex])
    if (!data) {
      throw new Error('动画数据加载失败')
    }
    
    animationData.value = data
    
    lottieInstance.value = lottie.loadAnimation({
      container: lottieContainer.value,
      renderer: rendererType.value,
      loop: true,
      autoplay: true,
      animationData: data
    })
    
    lottieInstance.value.addEventListener('dataReady', () => {
      console.log('动画数据加载完成')
      isReady.value = true
    })
    
    lottieInstance.value.addEventListener('dataFailed', (error) => {
      console.error('动画加载失败:', error)
    })
    
    currentAnimation.value = animationFiles[currentIndex].split('/').pop()
    
  } catch (error) {
    console.error('动画初始化失败:', error)
  }
}

// 控制函数
const playAnimation = () => {
  if (lottieInstance.value) {
    lottieInstance.value.play()
  }
}

const pauseAnimation = () => {
  if (lottieInstance.value) {
    lottieInstance.value.pause()
  }
}

const stopAnimation = () => {
  if (lottieInstance.value) {
    lottieInstance.value.stop()
  }
}

const changeAnimation = () => {
  currentIndex = (currentIndex + 1) % animationFiles.length
  initAnimation()
}

// 生命周期
onMounted(async () => {
  await nextTick()
  initAnimation()
})

onUnmounted(() => {
  if (lottieInstance.value) {
    lottieInstance.value.destroy()
    lottieInstance.value = null
  }
})
</script>

<style lang="scss" scoped>
.container {
  padding: 20px;
  background: #f5f5f5;
  min-height: 100vh;
}

.header {
  text-align: center;
  margin-bottom: 30px;
}

.title {
  font-size: 24px;
  font-weight: bold;
  color: #333;
}

.test-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 15px;
  display: block;
}

.animation-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
  background: #f8f9fa;
  border-radius: 8px;
}

.lottie-container {
  width: 100%;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #666;
}

.controls {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.control-btn {
  flex: 1;
  min-width: 80px;
  padding: 12px 16px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s ease;
  
  &:active {
    background: #5a6fd8;
  }
}

.info {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.info-text {
  display: block;
  margin-bottom: 8px;
  color: #666;
  font-size: 14px;
}
</style> 