<template>
  <view class="card-swiper-wrapper">
    <view
      class="card-swiper-inner"
      @touchstart.stop="onTouchStart"
      @touchmove.stop="onTouchMove"
      @touchend.stop="onTouchEnd"
      @touchcancel.stop="onTouchCancel"
    >
      <!-- 显示多个卡片实现堆叠效果 -->
      <view
        v-for="(item, index) in visibleCards"
        :key="item.id"
        :class="['card-item', { 'active': index === 0, 'stacked': index > 0 }]"
        :style="getCardStyle(index)"
      >
        <view class="info-list">
          <view class="info-row">
            <view class="info-label"><span class="info-icon iconfont icon-banbengengxin"></span>{{ t('esim.coverage') }}</view>
            <view class="info-value">{{ item.region }}</view>
          </view>
          <view class="info-row">
            <view class="info-label"><span class="info-icon iconfont icon-a-shangchuanxiazai"></span>{{ t('esim.data') }}</view>
            <view class="info-value">{{ item.data }}</view>
          </view>
          <view class="info-row">
            <view class="info-label"><span class="info-icon iconfont icon-youxiaoqi"></span>{{ t('esim.validity') }}</view>
            <view class="info-value">{{ item.validity + ' ' + t('common.day') }}</view>
          </view>
          <view class="info-row">
            <view class="info-label"><span class="info-icon iconfont icon-jiagebaohu"></span>{{ t('order.price') }}</view>
            <view class="info-value price">{{ '$ ' + item.price }}</view>
          </view>
          <view class="card-actions">
            <button class="btn-buy" @click="onBuy" @touchstart="onBuyButtonTouch" @touchend="onBuyButtonTouchEnd">{{ t('globalEsim.buyNow') }}</button>
          </view>
        </view>
      </view>
    </view>
    <view class="card-index">
      {{ t('regionPackage.packageCount') }} · {{ infoList.length > 0 ? ((currentIndex % infoList.length) + 1) : 0 }}/{{ infoList.length }}
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'

import { t } from '@/utils/i18n.js'
import { queryOperators } from '@/api/package.js'
import '@/static/fonts/iconfont.css'

const emit = defineEmits(['buy-now'])

const infoList = ref([])
const loading = ref(false)
const currentIndex = ref(0)
const transitionName = ref('slide-left')

// 计算可见的卡片（固定显示4个重叠卡片或单个卡片）
const visibleCards = computed(() => {
  if (infoList.value.length === 0) return []
  
  const cards = []
  const total = infoList.value.length
  
  if (total <= 1) {
    // 当套餐数据小于等于1时，直接显示卡片
    const packageItem = infoList.value[0]
    if (packageItem) {
      cards.push({
        id: packageItem.id,
        title: packageItem.title,
        coverage: packageItem.coverage || 'N/A',
        region: packageItem.region || packageItem.coverage,
        data: packageItem.data || 'N/A',
        validity: packageItem.validity || packageItem.day || 'N/A',
        price: packageItem.price || 'N/A',
        countries: packageItem.countries || [],
        operator: packageItem.operator,
        text: packageItem.text,
        voice: packageItem.voice,
        originalIndex: 0
      })
    }
  } else {
    // 当套餐数据大于1时，固定设置4个重叠卡片
    for (let i = 0; i < 4; i++) {
      const index = (currentIndex.value + i) % total
      const packageItem = infoList.value[index]
      if (packageItem) {
        cards.push({
          id: packageItem.id,
          title: packageItem.title,
          coverage: packageItem.coverage || 'N/A',
          region: packageItem.region || packageItem.coverage,
          data: packageItem.data || 'N/A',
          validity: packageItem.validity || packageItem.day || 'N/A',
          price: packageItem.price || 'N/A',
          countries: packageItem.countries || [],
          operator: packageItem.operator,
          text: packageItem.text,
          voice: packageItem.voice,
          originalIndex: index
        })
      }
    }
  }
  
  return cards
})


// 获取卡片样式
const getCardStyle = (index) => {
  if (index === 0) {
    // 当前卡片 - 按照图片效果设置滑动
    const slideOffset = deltaX.value * 0.8 // 增加滑动幅度，更明显跟随手指
    const rotation = deltaX.value * 0.1 // 添加轻微旋转效果
    return {
      zIndex: 10,
      opacity: 1,
      transform: `translateX(calc(-50% + ${slideOffset}rem)) translateY(0) scale(1) rotate(${rotation}deg)`
    }
  } else {
    // 堆叠的卡片 - 左右居中，增加上下偏移
    const offsetY = index * 1.2 // 向下偏移
    const scale = 1 - (index * 0.1) // 保持缩放差异
    const opacity = 1 // 保持透明度差异
    
    return {
      zIndex: 10 - index,
      opacity: Math.max(0.2, opacity), // 确保最小透明度
      transform: `translateX(-50%) translateY(${offsetY}rem) scale(${scale})`
    }
  }
}

// 获取套餐数据
const fetchPackages = async (citySlug) => {
  loading.value = true
  // 清空之前的数据
  infoList.value = []
  
  try {
    const response = await queryOperators(citySlug)
    if (response.success && response.data && response.data.length > 0) {
      // 获取第一个运营商的packages字段
      response.data.forEach(operator => {
        if (operator.packages && operator.packages.length > 0) {
        // 转换数据格式以适配现有UI
        // infoList.value = operator.packages.map(pkg => ({
        //   id: pkg.id,
        //   title: pkg.title,
        //   region: operator.title || citySlug,
        //   data: pkg.data || 'N/A',
        //   validity: pkg.validity || 'N/A',
        //   price: pkg.price || 'N/A',
        //   operator: operator
        // }))
          let newPkg = operator.packages.map(pkg => ({
            id: pkg.id,
            title: pkg.title,
            region: operator.countries[0].title || citySlug,
            data: pkg.data || 'N/A',
            validity: pkg.day || 'N/A',
            price: pkg.price || 'N/A',
            operator: operator,
            text: pkg.text,
            voice: pkg.voice,
          }))
          infoList.value.push(...newPkg)
        }
      })
    } else {
      console.error('获取套餐数据失败:', response.message)
      infoList.value = []
    }
  } catch (error) {
    console.error('获取套餐数据异常:', error)
    infoList.value = []
  } finally {
    loading.value = false
  }
}

// 暴露方法供父组件调用
const loadPackages = async (citySlug) => {
  // 清空之前的数据
  infoList.value = []
  currentIndex.value = 0
  
  // 加载新数据
  await fetchPackages(citySlug)
}

// 暴露给父组件
defineExpose({
  loadPackages
})

// 组件挂载时默认加载world数据
onMounted(() => {
})

let startX = 0
let startY = 0
let isHorizontalGesture = false
const deltaX = ref(0)
let isSliding = false
const HORIZONTAL_LOCK_THRESHOLD = 8
const SWIPE_TRIGGER_DISTANCE = 48

function resetTouchState() {
  startX = 0
  startY = 0
  deltaX.value = 0
  isHorizontalGesture = false
}

function onTouchStart(e) {
  if (isSliding || !e.touches || !e.touches.length) return
  startX = e.touches[0].clientX
  startY = e.touches[0].clientY
  deltaX.value = 0
  isHorizontalGesture = false
}

function onTouchMove(e) {
  if (isSliding || !e.touches || !e.touches.length) return
  const moveX = e.touches[0].clientX - startX
  const moveY = e.touches[0].clientY - startY

  if (!isHorizontalGesture && Math.max(Math.abs(moveX), Math.abs(moveY)) > HORIZONTAL_LOCK_THRESHOLD) {
    isHorizontalGesture = Math.abs(moveX) > Math.abs(moveY)
  }

  // Leave vertical moves to the page scroll container. Only horizontal drags move cards.
  if (!isHorizontalGesture) return
  deltaX.value = moveX
  if (e.cancelable) e.preventDefault()
}

function onTouchEnd() {
  if (isSliding) return
  if (!isHorizontalGesture || Math.abs(deltaX.value) < SWIPE_TRIGGER_DISTANCE) {
    resetTouchState()
    return
  }

  isSliding = true
  if (deltaX.value < 0) {
    transitionName.value = 'slide-left'
    setCurrent(currentIndex.value + 1)
  } else {
    transitionName.value = 'slide-right'
    setCurrent(currentIndex.value - 1)
  }

  setTimeout(() => {
    resetTouchState()
    isSliding = false
  }, 250)
}

function onTouchCancel() {
  resetTouchState()
}

function setCurrent(idx) {
  const len = infoList.value.length
  if (len === 0) return
  currentIndex.value = (idx + len) % len
}

const onBuy = () => {
  // 使用当前可见卡片的数据，确保数据结构一致
  const currentItem = visibleCards.value[0]
  
  if (currentItem) {
    // 传递当前卡片、空topup列表、所有套餐列表、当前索引、套餐类型
    emit('buy-now', currentItem, [], infoList.value, currentIndex.value, 'local')
  }
}

// 购买按钮触摸事件处理
const onBuyButtonTouch = (e) => {
  e.stopPropagation() // 阻止事件冒泡到容器
}

const onBuyButtonTouchEnd = (e) => {
  e.stopPropagation() // 阻止事件冒泡到容器
  e.preventDefault() // 阻止默认行为
  
  // 在H5环境下，touchstart事件可能比click事件更可靠
  // #ifdef H5
  onBuy()
  // #endif
}
</script>
<!-- 引入static/fonts/iconfont.css -->
<style lang="scss" scoped>
.card-swiper-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  // margin: 0.5rem auto 1rem auto; /* 增加下边距确保底部元素不被遮挡 */
  margin: 0.2rem auto 1rem auto; /* 增加下边距确保底部元素不被遮挡 */
}
.card-swiper-inner {
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  position: relative;
  /* 增加最小高度确保卡片内容完全显示 */
  min-height: 14.4rem;
  padding: 0.2rem 0 0.1rem 0; /* 最小padding */
  /* iOS触摸优化 */
  -webkit-overflow-scrolling: touch;
  -webkit-tap-highlight-color: transparent;
  /* 防止滚动事件 */
  /* Let vertical drags scroll the page while JavaScript handles horizontal card swipes. */
  touch-action: pan-y;
}

.card-item {
  position: absolute;
  width: 80vw;
  background: linear-gradient(135deg, #f8f9ff 60%, #e3e7fa 100%);
  border-radius: 0.5rem;
  box-shadow: 0 0.3rem 1.2rem rgba(102, 126, 234, 0.13);
  padding: 0;
  box-sizing: border-box;
  cursor: pointer;
  user-select: none;
  transition: transform 0.25s cubic-bezier(0.4, 0.0, 0.2, 1), opacity 0.25s ease;
  left: 50%;
  top: 0;
  /* iOS兼容性优化 */
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  perspective: 1000;
}

.card-item.active {
  z-index: 10;
  opacity: 1;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0,0,0,0.10), 0.8rem 0.6rem 1.2rem -0.2rem rgba(102, 126, 234, 0.18);
}

.card-item.stacked {
  z-index: 8;
  /* 使用更深的主题色渐变，增强对比度 */
  background: linear-gradient(135deg, #e8ecf7 40%, #d1d9f0 100%) !important;
  box-shadow: 0 0.1rem 0.4rem rgba(102, 126, 234, 0.15);
  pointer-events: none;
}

/* 堆叠卡片的内容稍微变淡，但仍然可见 */
.card-item.stacked .info-list {
  opacity: 0.6;
}
.card-header {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 0.7rem;
}
.country-flag {
  width: 2.2rem;
  height: 1.6rem;
  border-radius: 0.4rem;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 0.13rem 0.53rem rgba(102, 126, 234, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
}
.country-flag-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.card-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #222;
}
.card-details {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  margin-top: 0.5rem;
}
.detail-item {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  font-size: 1rem;
  color: #333;
}
.detail-icon {
  font-size: 1.2rem;
  min-width: 1.4rem;
  text-align: center;
}
.detail-label {
  color: #666;
  font-size: 1rem;
  min-width: 4.5rem;
}
.detail-value {
  color: #1a1a1a;
  font-weight: 500;
  font-size: 1rem;
}
.info-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  color: #000000;
  font-size: 1.1rem;
  margin: 0.5rem auto;
}
.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255,255,255,0.18);
  padding: 0.3rem 1rem; /* 减少内边距 */
  font-size: 1rem; /* 稍微减小字体 */
  font-weight: 400;
}
.info-row:last-child {
  border-bottom: none;
}
.info-label {
  display: flex;
  align-items: center;
  font-weight: 400;
  font-size: 0.9rem;
  letter-spacing: 1px;
}
.info-icon {
  margin-right: 0.5rem;
  // font-size: 1.2rem;
  font-size: 1.0rem;
}
.info-value {
  font-weight: 500;
  font-size: 1.1rem;
  text-align: right;
}
.info-value.price {
  font-size: 1.3rem;
  font-weight: 700;
  color: #000000;
}
.card-actions {
  display: flex;
  justify-content: center;
  padding: 0.5rem 1.2rem; /* 减少内边距 */
  border-top: 1px solid rgba(255,255,255,0.18);
  margin: 0;
  gap: 0;
}
.btn-buy {
  width: 100%;
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 0.5rem;
  font-size: 0.9rem; /* 稍微减小字体 */
  font-weight: 600;
  padding: 0.6rem 0; /* 减少按钮高度 */
  line-height: 1;
  box-shadow: 0 0.2rem 0.5rem rgba(102, 126, 234, 0.2);
  transition: all 0.3s ease;
  cursor: pointer;
}
.card-index {
  width: 80vw;
  text-align: center;
  color: #888;
  font-size: 0.95rem;
  margin: 0.3rem auto 0 auto; /* 减少上边距 */
  letter-spacing: 1px;
}
</style> 