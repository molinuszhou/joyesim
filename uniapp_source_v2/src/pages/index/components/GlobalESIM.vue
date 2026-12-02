<template>
  <view class="global-esim">
    <!-- 内容类型标签 -->
    <view class="content-tabs">
      <view 
        class="content-tab" 
        :class="{ active: activeContentTab === 'data' }"
        @click="switchContentTab('data')"
      >
        <text class="content-tab-text">{{ t('globalEsim.data') }}</text>
      </view>
      <view 
        class="content-tab" 
        :class="{ active: activeContentTab === 'data-call-sms' }"
        @click="switchContentTab('data-call-sms')"
      >
        <text class="content-tab-text">{{ t('globalEsim.dataCallSms') }}</text>
      </view>
    </view>

    <!-- 加载状态 -->
    <view v-if="loading" class="loading-container">
      <view class="loading-spinner"></view>
      <text class="loading-text">{{ t('common.loading') }}</text>
    </view>

    <!-- 套餐列表 -->
    <view v-else class="packages-container">
      <view 
          v-for="packageItem in filteredPackages"
        :key="packageItem.id"
        class="package-section"
      >
        <!-- 套餐卡片 -->
        <view class="package-card">
          <view class="card-swiper-inner">
            <view class="card-item active">
              <!-- 套餐卡片内容 -->
              <view class="info-list">
                <!-- 最受欢迎标签 -->
                <view v-if="packageItem.is_most_popular" class="info-row popular-row">
                  <view class="info-label">
                    <span class="info-icon flame-icon">🔥</span>{{ t('globalEsim.mostPopular') }}
                  </view>
                  <!-- <view class="info-value">
                    <text class="view-all-text">></text>
                  </view> -->
                </view>

                <view class="info-row">
                  <view class="info-label">
                    <span class="info-icon iconfont icon-banbengengxin"></span>{{ t('esim.coverage') }}
                  </view>
                  <view class="info-value coverage-value" @click="handleCoverageClick(packageItem)">
                    {{ t('globalEsim.countriesRegions', { count: packageItem.operator.countries.length }) }}
                  </view>
                </view>
                <view class="info-row">
                  <view class="info-label">
                    <span class="info-icon iconfont icon-a-shangchuanxiazai"></span>{{ t('esim.data') }}
                  </view>
                  <view class="info-value">{{ packageItem.data }}</view>
                </view>
                
                <!-- 通话信息 - 仅在data-call-sms标签时显示 -->
                <view v-if="activeContentTab === 'data-call-sms' && packageItem.voice" class="info-row">
                  <view class="info-label">
                    <span class="info-icon iconfont icon-tonghua"></span>{{ t('globalEsim.voice') }}
                  </view>
                  <view class="info-value">{{ packageItem.voice + ' ' + t('common.minute') }}</view>
                </view>
                
                <!-- 短信信息 - 仅在data-call-sms标签时显示 -->
                <view v-if="activeContentTab === 'data-call-sms' && packageItem.text" class="info-row">
                  <view class="info-label">
                    <span class="info-icon iconfont icon-duanxin"></span>{{ t('globalEsim.sms') }}
                  </view>
                  <view class="info-value">{{ packageItem.text + ' ' + t('common.piece') }}</view>
                </view>
                
                <view class="info-row">
                  <view class="info-label">
                    <span class="info-icon iconfont icon-youxiaoqi"></span>{{ t('esim.validity') }}
                  </view>
                  <view class="info-value">{{ packageItem.validity + ' ' + t('common.day')}}</view>
                </view>
                <view class="info-row">
                  <view class="info-label">
                    <span class="info-icon iconfont icon-jiagebaohu"></span>{{ t('order.price') }}
                  </view>
                  <view class="info-value price">{{ '$ ' + packageItem.price }}</view>
                </view>
                <view class="info-row buy-row">
                  <button class="btn-buy" @click="onBuy(packageItem)">{{ t('globalEsim.buyNow') }}</button>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { t } from '@/utils/i18n.js'
import { queryOperators } from '@/api/package.js'
import '@/static/fonts/iconfont.css'

const props = defineProps({
  packages: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['showCoverage', 'showBuyNow'])

const activeContentTab = ref('data')
const globalESIMData = ref({})
const loading = ref(false)

// 获取全球套餐数据
const fetchGlobalPackages = async () => {
  loading.value = true
  try {
    const response = await queryOperators('world')
    if (response.success && response.data && response.data.length > 0) {
      // 获取第一个运营商的packages字段
      const dataPackages = [];
      const voicePackages = [];
      response.data.forEach(operator => {
        const pks = operator.packages || []
        pks.forEach(pkg => {
          const newOperator = {...operator}
          // delete newOperator.packages
          const newPkg = {
            operator: { ...newOperator },
            id: pkg.id,
            title: pkg.title,
            coverage: t('regionPackage.countriesRegions', { count: newOperator.countries.length }),
            is_most_popular: false,
            data: pkg.data || 'N/A',
            validity: pkg.day || 'N/A',
            price: pkg.price || 'N/A',
            countries: newOperator.countries,
            voice: pkg.voice,
            text: pkg.text,
          }

          if(newPkg.voice){
            voicePackages.push(newPkg)
          }else{
            dataPackages.push(newPkg)
          }
        })
      })
      globalESIMData.value = {
        dataPackages: dataPackages,
        voicePackages: voicePackages
      }
    } else {
      globalESIMData.value = {
        dataPackages: [],
        voicePackages: []
      }
    }
  } catch (error) {
    console.error('获取全球套餐数据失败:', error)
    globalESIMData.value = {
      dataPackages: [],
      voicePackages: []
    }
  } finally {
    loading.value = false
  }
}

// 切换内容标签
const switchContentTab = async (tab) => {
  // 如果数据还没有加载，先显示loading
  if (!globalESIMData.value.dataPackages?.length && !globalESIMData.value.voicePackages?.length) {
    loading.value = true
  }
  
  activeContentTab.value = tab
  
  // 如果数据还没有加载，重新获取数据
  if (!globalESIMData.value.dataPackages?.length && !globalESIMData.value.voicePackages?.length) {
    await fetchGlobalPackages()
  }
}

// 根据当前标签过滤套餐
const filteredPackages = computed(() => {
  if (activeContentTab.value === 'data') {
    // 只显示数据套餐（voice为null的）
    return globalESIMData.value.dataPackages
  } else {
    // 显示数据/通话/短信套餐（voice有值的）
    return globalESIMData.value.voicePackages
  }
})

// 组件挂载时获取数据
onMounted(() => {
  fetchGlobalPackages()
})

const onBuy = (packageItem) => {
  // 全球套餐保持原有逻辑，只传递当前卡片数据
  emit('showBuyNow', packageItem, [], [], 0, 'global')
}

// 处理覆盖范围点击
const handleCoverageClick = (packageItem) => {
  emit('showCoverage', packageItem.operator.countries)
}

// 重新加载数据
const reloadData = async () => {
  try {
    // 重新获取全球套餐数据
    await fetchGlobalPackages()
  } catch (error) {
    console.error('重新加载GlobalESIM数据失败:', error)
  }
}

// 暴露方法给父组件
defineExpose({
  reloadData
})
</script>

<style lang="scss" scoped>
.global-esim {
  width: 100%;
  margin-bottom: 0.7rem;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: max(8vh, 60rpx) max(4vw, 24rpx);
  gap: max(2vh, 16rpx);
}

.loading-spinner {
  width: max(3vw, 24rpx);
  height: max(3vw, 24rpx);
  border: 3rpx solid #f3f3f3;
  border-top: 3rpx solid #007aff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  font-size: max(0.875rem, 22rpx);
  color: #666;
  font-weight: 500;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.content-tabs {
  display: flex;
  gap: max(1vw, 8rpx);
  margin: max(1vh, 8rpx) max(2vw, 16rpx);
}

.content-tab {
  flex: 1;
  background: white;
  padding: max(1vh, 8rpx) max(2vw, 16rpx);
  border-radius: 12rpx;
  text-align: center;
  transition: all 0.3s ease;
  border: 1rpx solid transparent;
  cursor: pointer;
  
  &.active {
    background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
    border-color: transparent;
    box-shadow: 0 2rpx 4rpx rgba(248, 87, 87, 0.2);
  }
  
  &:active {
    transform: scale(0.98);
  }
}

.content-tab-text {
  font-size: max(0.875rem, 24rpx);
  color: #1a1a1a;
  font-weight: 600;
  letter-spacing: 0.5rpx;
  
  .content-tab.active & {
    color: white;
  }
}

.packages-container {
  display: flex;
  // flex-direction: column;
  gap: max(2vh, 16rpx);
}

.package-section {
  width: 100%;
}

.info-row.popular-row {
  background: rgba(255, 248, 220, 0.8);
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
  
  .info-label {
    color: #ff6b35;
    font-weight: 600;
  }
  
  .flame-icon {
    color: #ff6b35;
    font-size: 1.0rem;
  }
  
  .view-all-text {
    color: #ff6b35;
    font-weight: 600;
  }
}

.package-card {
  width: 100%;
  display: flex;
  // flex-direction: column;
  align-items: center;
  margin: 0 auto;
  position: relative;
}

.card-swiper-inner {
  width: 90vw;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  z-index: 1;
}

.card-item {
  position: relative;
  width: 100%;
  background: linear-gradient(135deg, #f8f9ff 60%, #e3e7fa 100%);
  border-radius: 1.2rem;
  box-shadow: 0 0.3rem 1.2rem rgba(248, 87, 87, 0.13);
  padding: 0;
  box-sizing: border-box;
  cursor: pointer;
  user-select: none;
  transition: box-shadow 0.3s, opacity 0.3s;
  z-index: 1;
}

.card-item.active {
  z-index: 2;
  opacity: 1;
  box-shadow: 0 0.6rem 1.5rem -0.2rem rgba(0,0,0,0.10), 0.8rem 0.6rem 1.2rem -0.2rem rgba(102, 126, 234, 0.18);
}

.info-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  color: #000000;
  font-size: 1.1rem;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255,255,255,0.18);
  // padding: 0.5rem 1.2rem;
  padding: 0.3rem 1rem;
  font-size: 1.1rem;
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

.coverage-value {
  border: 1px dashed #000000;
  padding: 0.2rem 0.5rem;
  border-radius: 0.3rem;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.875rem;
  &:active {
    background-color: rgba(0, 0, 0, 0.05);
    transform: scale(0.98);
  }
}

.buy-row {
  justify-content: center;
  padding: 0.5rem 1.2rem;
  border-top: 1px solid rgba(255,255,255,0.18);
}

.btn-buy {
  width: 100%;
  background: linear-gradient(135deg, #667eea8a 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 600;
  // padding: 0.8rem 0;
  padding: 0.6rem 0; /* 减少按钮高度 */
  line-height: 1rem;
  box-shadow: 0 0.2rem 0.5rem rgba(102, 126, 234, 0.2);
  transition: all 0.3s ease;
  cursor: pointer;
  
  &:active {
    transform: scale(0.98);
    box-shadow: 0 0.1rem 0.3rem rgba(102, 126, 234, 0.3);
  }
}
</style> 