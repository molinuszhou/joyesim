<template>
  <view class="modal-overlay-iosinstall" v-if="visible" @click="handleOverlayClick">
    <view class="modal-content-iosinstall" @click.stop>
      <!-- 顶部导航 -->
      <view class="modal-header-iosinstall">
        <view class="header-left" @click="handleClose">
          <text class="back-icon iconfont icon-arrowleft"></text>
        </view>
        <text class="header-title">{{ nativeAndroidHost ? t('esim.installEsim') : t('iosInstall.title') }}</text>
        <view class="header-right">
          <text class="more-icon" @click="toggleMoreMenu">⋯</text>
        </view>
      </view>

      <!-- 安装方式选择 -->
      <view class="install-method-tabs">
        <view 
          class="tab-item" 
          :class="{ active: installMethod === 'qr' }"
          @click="installMethod = 'qr'"
        >
          <text class="tab-text">{{ t('iosInstall.qrCode') }}</text>
        </view>
        <view 
          class="tab-item" 
          :class="{ active: installMethod === 'manual' }"
          @click="installMethod = 'manual'"
        >
          <text class="tab-text">{{ t('iosInstall.manual') }}</text>
        </view>
      </view>

      <!-- 警告信息 -->
      <view class="warning-banner">
        <text class="warning-text">{{ t('iosInstall.warning') }}</text>
      </view>

      <!-- 步骤1：选择iOS版本 -->
      <view v-if="!nativeAndroidHost" class="step-section">
        <text class="step-title">{{ t('iosInstall.step1Title') }}</text>
        <view class="dropdown-container">
          <view class="ios-version-dropdown" @click="toggleVersionDropdown">
            <text class="dropdown-text">{{ selectedVersionText }}</text>
            <text class="dropdown-arrow iconfont" :class="showVersionDropdown ? 'icon-arrow-up' : 'icon-arrow-down'"></text>
          </view>
          <!-- iOS版本下拉列表 -->
          <view class="version-dropdown-card" v-if="showVersionDropdown">
            <view class="dropdown-header">
              <text class="dropdown-title">{{ t('iosInstall.selectIosVersion') }}</text>
              <text class="dropdown-chevron iconfont icon-arrow-up"></text>
            </view>
            <view class="dropdown-separator"></view>
            <view class="dropdown-options">
              <view 
                v-for="version in iosVersions" 
                :key="version.version || 'other'"
                class="dropdown-option"
                @click="selectVersion(version)"
              >
                <text class="option-text">{{ getVersionText(version.version) }}</text>
              </view>
            </view>
          </view>
        </view>
        <text class="step-description">{{ t('iosInstall.selectIosVersionDesc') }}</text>
      </view>

      <!-- 步骤2：安装 eSIM（Android 内置 eSIM 使用二维码；可拆卸 eSIM 可通过受支持读卡器写入） -->
      <view class="step-section">
        <text class="step-title">{{ t('iosInstall.step2Title') }}</text>
        
        <!-- 二维码方式 -->
        <view v-if="installMethod === 'qr'" class="qr-section">
          <view class="qr-content-wrapper">
            <view class="qr-code-container">
              <image 
                class="qr-code-image" 
                :src="currentInstallationData?.qr_code_url || ''" 
                mode="aspectFit"
                @load="onQrCodeLoad"
                @error="onQrCodeError"
                crossorigin="anonymous"
              ></image>
            </view>
            <text class="qr-description">{{ t('iosInstall.scanQrCode') }}</text>
            <text v-if="nativeAndroidHost" class="android-embedded-esim-hint">内置 eSIM：请在系统设置中选择“添加 eSIM”，再扫描此二维码。本应用不会直接写入手机内置 eSIM。</text>
            <view class="qr-actions">
              <view class="action-btn share-btn" @click="handleScreenshot">
                <text class="btn-text">{{ t('iosInstall.shareQrCode') }}</text>
              </view>
            </view>
          </view>
          
          <!-- 详细步骤说明 -->
          <view class="steps-container">
            <view 
              v-for="(step, index) in currentInstallationData?.steps" 
              :key="index"
              class="step-item"
            >
              <text class="step-number">{{ index }}</text>
              <text class="step-text">{{ step }}</text>
            </view>
          </view>
        </view>

        <!-- 手动方式 -->
        <view v-else class="manual-section">
          <view class="manual-content-wrapper">
            <view class="manual-info-card">
              <view class="info-row">
                <text class="info-label">{{ t('iosInstall.smdpAddress') }}</text>
                <text class="copy-icon iconfont icon-fuzhi" @click="copyToClipboard(currentInstallationData?.smdp_address)"></text>
              </view>
              <text class="info-value">{{ currentInstallationData?.smdp_address || '' }}</text>
              
              <view class="info-row">
                <text class="info-label">{{ t('iosInstall.activationCode') }}</text>
                <text class="copy-icon iconfont icon-fuzhi" @click="copyToClipboard(currentInstallationData?.activation_code)"></text>
              </view>
              <text class="info-value">{{ currentInstallationData?.activation_code || '' }}</text>
            </view>
            <view v-if="nativeProvisioningAvailable" class="native-provisioning-card">
              <text class="native-provisioning-title">写入可拆卸 eSIM 卡</text>
              <text class="native-provisioning-description">仅可用于已获 JoyeSIM ARA-M 授权的可拆卸 eSIM 卡，或兼容的 USB CCID 读卡器。</text>
              <view class="native-provisioning-button" :class="{ disabled: nativeProvisioningBusy }" @click="startNativeProvisioning">
                <text class="btn-text">{{ nativeProvisioningBusy ? nativeProvisioningText : '写入 SIM 卡 eUICC' }}</text>
              </view>
              <view v-if="usbCcidAvailable" class="native-provisioning-button usb-ccid-button" :class="{ disabled: nativeProvisioningBusy }" @click="startUsbCcidProvisioning">
                <text class="btn-text">{{ nativeProvisioningBusy ? nativeProvisioningText : '通过 USB CCID 读卡器写入 eSIM' }}</text>
              </view>
              <text v-if="nativeProvisioningText" class="native-provisioning-status">{{ nativeProvisioningText }}</text>
            </view>
            <text class="manual-description">{{ t('iosInstall.manualInstallDesc') }}</text>
          </view>
          
          <!-- 详细步骤说明 -->
          <view class="steps-container">
            <view 
              v-for="(step, index) in currentInstallationData?.steps" 
              :key="index"
              class="step-item"
            >
              <text class="step-number">{{ index }}</text>
              <text class="step-text">{{ step }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 步骤3：访问数据 -->
      <view class="step-section">
        <text class="step-title">{{ t('iosInstall.step3Title') }}</text>
        
        <!-- <view class="network-info-card">
          <view class="network-section">
            <text class="network-label">{{ t('iosInstall.network') }}</text>
            <text class="info-icon iconfont icon-info"></text>
          </view>
          
          <view class="apn-section">
            <text class="apn-label">{{ t('iosInstall.apn') }}</text>
            <text class="apn-value">{{ t('iosInstall.apnAutoSet') }}</text>
          </view>
          
          <view class="roaming-section">
            <text class="roaming-label">{{ t('iosInstall.dataRoaming') }}</text>
            <text class="roaming-value">{{ t('iosInstall.on') }}</text>
          </view>
        </view> -->
        
        <!-- 网络设置详细步骤说明 -->
        <view class="steps-container">
          <view 
            v-for="(step, index) in selectedVersion?.network_setup?.steps" 
            :key="index"
            class="step-item"
          >
            <text class="step-number">{{ index }}</text>
            <text class="step-text">{{ step }}</text>
          </view>
        </view>
      </view>

      <!-- 底部按钮 -->
      <view class="bottom-actions">
        <view class="step-by-step-btn" @click="showStepByStepGuide">
          <text class="btn-text">{{ t('iosInstall.showStepByStepGuide') }}</text>
        </view>
      </view>
      
      <!-- 更多选项弹出菜单 -->
      <view class="more-menu-overlay" v-if="showMoreMenu" @click="hideMoreMenu">
        <view class="more-menu-content" @click.stop>
          <view class="more-menu-header">
            <text class="more-menu-title">{{ t('iosInstall.moreMenuTitle') }}</text>
          </view>
          <view class="more-menu-separator"></view>
          <view class="more-menu-options">
            <view class="more-menu-option" @click="handleImportantTips">
              <text class="option-text">{{ t('iosInstall.importantTips') }}</text>
              <text class="option-icon iconfont icon-zhongyaotishi"></text>
            </view>
            <view class="more-menu-separator"></view>
            <view class="more-menu-option" @click="handleScreenshot">
              <text class="option-text">{{ t('iosInstall.screenshot') }}</text>
              <text class="option-icon iconfont icon-jietu"></text>
            </view>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 分步指南模态框 -->
    <StepByStepGuideModal 
      :visible="showGuideModal"
      @close="hideStepByStepGuide"
    />
    
    <!-- 重要提示模态框 -->
    <ImportantTipsModal 
      :visible="showImportantTipsModal"
      @close="showImportantTipsModal = false"
    />
    

  </view>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { t } from '@/utils/i18n.js'
import testData from '@/api/testGetSimInstructions_zh.json'
import StepByStepGuideModal from './StepByStepGuideModal.vue'
import ImportantTipsModal from './ImportantTipsModal.vue'
import html2canvas from 'html2canvas'

import "@/static/fonts/iconfont.css"
import "@/static/fonts2/iconfont.css"
import { getSimInstructionsByIccid } from '@/api/esim.js'
import {
  getNativeEsimCapabilities,
  isNativeProvisioningAvailable,
  onNativeEsimEvent,
  startNativeRemovableProvisioning,
  startNativeUsbCcidProvisioning
} from '@/utils/native-esim.js'

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  esimData: {
    type: Object,
    default: () => {}
  }
})

// Emits
const emit = defineEmits(['close'])

// 响应式数据
const installMethod = ref('qr') // 'qr' 或 'manual'
const showVersionDropdown = ref(false)
const selectedVersion = ref(null)
const showGuideModal = ref(false)
const showImportantTipsModal = ref(false)
const showMoreMenu = ref(false)
const qrCodeLoaded = ref(false) // 二维码加载状态
const instructionsData = ref(null)
const lastLoadedIccid = ref(null)
const nativeAndroidHost = ref(false)
const nativeProvisioningAvailable = ref(false)
const usbCcidAvailable = ref(false)
const nativeProvisioningBusy = ref(false)
const nativeProvisioningText = ref('')
let removeNativeEsimListener = null

// 从接口数据中获取iOS版本列表
const iosVersions = computed(() => {
  return instructionsData.value?.ios || []
})

// 当前选中的版本文本
const selectedVersionText = computed(() => {
  if (!selectedVersion.value) {
    return t('iosInstall.selectIosVersion')
  }
  return getVersionText(selectedVersion.value.version)
})

// 获取版本显示文本
const getVersionText = (version) => {
  if (!version) return t('iosInstall.other')
  if (version === '15.0,14.0,13.0,12.0') return t('iosInstall.ios15AndEarlier')
  if (version === '16.0') return t('iosInstall.ios16')
  if (version === null) return t('iosInstall.ios17AndLater')
  return `iOS ${version}`
}

// 当前安装数据
const currentInstallationData = computed(() => {
  if (!selectedVersion.value) return null
  
  if (installMethod.value === 'qr') {
    return selectedVersion.value.installation_via_qr_code
  } else {
    return selectedVersion.value.installation_manual
  }
})

const nativeActivationCode = computed(() => {
  const data = currentInstallationData.value
  if (!data) return ''
  return data.smdp_address_and_activation_code ||
    (data.smdp_address && data.activation_code ? `LPA:1$${data.smdp_address}$${data.activation_code}` : '')
})

// 解析后端返回结构中的 instructions
const parseInstructions = (raw) => {
  return raw?.data?.data?.instructions || raw?.data?.instructions || raw?.instructions || null
}

// 拉取安装说明
const fetchSimInstructions = async () => {
  const iccid = props.esimData?.sims?.[0]?.iccid || props.esimData?.iccid
  if (!iccid) return
  
  if (lastLoadedIccid.value === iccid && instructionsData.value) return
  
  try {
    uni.showLoading({ title: t('common.loading') })
    const result = await getSimInstructionsByIccid(iccid)
    if (result?.success && result.data) {
      const instructions = parseInstructions(result.data)
      if (instructions?.ios && Array.isArray(instructions.ios)) {
        instructionsData.value = instructions
        // 重置选择与二维码加载状态
        selectedVersion.value = null
        qrCodeLoaded.value = false
        lastLoadedIccid.value = iccid
      } else {
        // 回退到本地测试数据
        const fallback = parseInstructions(testData.response.body.data)
        if (fallback?.ios) {
          instructionsData.value = fallback
          selectedVersion.value = null
          qrCodeLoaded.value = false
          uni.showToast({ title: t('error.requestFailed'), icon: 'none' })
        } else {
          uni.showToast({ title: t('error.requestFailed'), icon: 'none' })
        }
      }
    } else {
      // 回退到本地测试数据
      const fallback = parseInstructions(testData.response.body.data)
      if (fallback?.ios) {
        instructionsData.value = fallback
        selectedVersion.value = null
        qrCodeLoaded.value = false
        uni.showToast({ title: result?.message || t('error.requestFailed'), icon: 'none' })
      } else {
        uni.showToast({ title: result?.message || t('error.requestFailed'), icon: 'none' })
      }
    }
  } catch (e) {
    // 回退到本地测试数据
    const fallback = parseInstructions(testData.response.body.data)
    if (fallback?.ios) {
      instructionsData.value = fallback
      selectedVersion.value = null
      qrCodeLoaded.value = false
      uni.showToast({ title: t('error.networkError'), icon: 'none' })
    } else {
      uni.showToast({ title: t('error.networkError'), icon: 'none' })
    }
  } finally {
    uni.hideLoading()
  }
}

const startNativeProvisioning = () => {
  if (nativeProvisioningBusy.value) return
  if (!nativeActivationCode.value) {
    uni.showToast({ title: 'Activation code is unavailable', icon: 'none' })
    return
  }

  try {
    nativeProvisioningBusy.value = true
    nativeProvisioningText.value = 'Checking removable eSIM card…'
    startNativeRemovableProvisioning({
      activationCode: nativeActivationCode.value,
      confirmationCode: '',
      imei: ''
    })
  } catch (_) {
    nativeProvisioningBusy.value = false
    nativeProvisioningText.value = 'Unable to start native eSIM provisioning.'
  }
}

const startUsbCcidProvisioning = () => {
  if (nativeProvisioningBusy.value) return
  if (!nativeActivationCode.value) {
    uni.showToast({ title: 'Activation code is unavailable', icon: 'none' })
    return
  }

  try {
    nativeProvisioningBusy.value = true
    nativeProvisioningText.value = 'Requesting USB reader permission…'
    startNativeUsbCcidProvisioning({
      activationCode: nativeActivationCode.value,
      confirmationCode: '',
      imei: ''
    })
  } catch (_) {
    nativeProvisioningBusy.value = false
    nativeProvisioningText.value = 'Unable to start USB CCID provisioning.'
  }
}

const handleNativeEsimEvent = (event) => {
  if (event?.type !== 'provisioning') return

  if (event.state === 'checking_card') {
    nativeProvisioningBusy.value = true
    nativeProvisioningText.value = 'Checking removable eSIM card…'
  } else if (event.state === 'downloading') {
    nativeProvisioningBusy.value = true
    nativeProvisioningText.value = `Writing eSIM profile: ${event.progress || 0}%`
  } else if (event.state === 'completed') {
    nativeProvisioningBusy.value = false
    nativeProvisioningText.value = 'eSIM profile was written successfully.'
    uni.showToast({ title: 'eSIM installed', icon: 'success' })
  } else if (event.state === 'failed') {
    nativeProvisioningBusy.value = false
    nativeProvisioningText.value = event.message || 'eSIM provisioning failed.'
    uni.showToast({ title: nativeProvisioningText.value, icon: 'none' })
  }
}

// 事件处理
const handleClose = () => {
  emit('close')
}

const handleOverlayClick = () => {
  handleClose()
}

const toggleVersionDropdown = () => {
  showVersionDropdown.value = !showVersionDropdown.value
}

const selectVersion = (version) => {
  selectedVersion.value = version
  showVersionDropdown.value = false
  // 重置二维码加载状态
  qrCodeLoaded.value = false
}

// 监听安装方式变化
watch(() => installMethod.value, () => {
  // 重置二维码加载状态
  qrCodeLoaded.value = false
})

const copyToClipboard = (text) => {
  if (text) {
    uni.setClipboardData({
      data: text,
      success: () => {
        uni.showToast({
          title: t('iosInstall.copy') + ' ' + t('common.success'),
          icon: 'success'
        })
      }
    })
  }
}

const showStepByStepGuide = () => {
  showGuideModal.value = true
}

const hideStepByStepGuide = () => {
  showGuideModal.value = false
}

const toggleMoreMenu = () => {
  showMoreMenu.value = !showMoreMenu.value
}

const hideMoreMenu = () => {
  showMoreMenu.value = false
}

const handleImportantTips = () => {
  hideMoreMenu()
  showImportantTipsModal.value = true
}

const handleTutorial = () => {
  hideMoreMenu()
  showStepByStepGuide()
}

const handleScreenshot = () => {
  hideMoreMenu()
  
  // 显示加载提示
  uni.showLoading({
    title: t('common.loading')
  })
  
  // 检查二维码是否已加载
  if (installMethod.value === 'qr' && currentInstallationData.value?.qr_code_url) {
    // 如果二维码模式且有待加载的二维码，等待加载完成
    if (!qrCodeLoaded.value) {
      // 等待二维码加载完成，最多等待3秒
      let waitCount = 0
      const waitForQrCode = () => {
        if (qrCodeLoaded.value || waitCount >= 30) {
          performScreenshot()
        } else {
          waitCount++
          setTimeout(waitForQrCode, 100)
        }
      }
      waitForQrCode()
    } else {
      performScreenshot()
    }
  } else {
    // 非二维码模式或没有二维码，直接截图
    performScreenshot()
  }
}

// 执行截图
const performScreenshot = () => {
  uni.showLoading({
    title: t('iosInstall.screenshotLoading')
  })
  
  // 延迟一点时间确保模态框完全渲染
  setTimeout(() => {
    takeScreenshotAndSave()
  }, 200)
}

// 使用html2canvas截图并保存功能
const takeScreenshotAndSave = () => {
  try {
    // 检查环境
    if (typeof document === 'undefined') {
      useFallbackScreenshot()
      return
    }
    
    // 获取要截图的元素
    const targetElement = document.querySelector('.modal-content-iosinstall')
    
    if (!targetElement) {
      useFallbackScreenshot()
      return
    }
    // 使用html2canvas进行截图
    html2canvas(targetElement, {
      useCORS: true, // 允许跨域图片
      allowTaint: true, // 允许污染画布
      scale: 2, // 提高截图质量
      backgroundColor: '#ffffff', // 设置背景色
      width: targetElement.offsetWidth,
      height: targetElement.offsetHeight,
      scrollX: 0,
      scrollY: 0
    }).then(canvas => {
      console.log('html2canvas截图成功')
      // 将canvas转换为base64图片
      const dataURL = canvas.toDataURL('image/png', 1.0)
      console.log('转换为base64成功')
      
      // 保存到相册
      saveBase64ToPhotosAlbum(dataURL)
    }).catch(error => {
      console.error('html2canvas截图失败:', error)
      useFallbackScreenshot()
    })
  } catch (error) {
    console.error('截图异常:', error)
    useFallbackScreenshot()
  }
}

// 备用截图方案
const useFallbackScreenshot = () => {
  // #ifdef APP-PLUS
  // APP环境下使用系统截图
  try {
    // 获取当前页面信息
    var pages = getCurrentPages()
    var page = pages[pages.length - 1]
    var currentWebview = page.$getAppWebview()
    
    // 创建Bitmap对象
    var bitmap = new plus.nativeObj.Bitmap('promoPage')
    
    // 绘制webview内容到bitmap
    currentWebview.draw(bitmap, function() {
      // 生成随机文件名
      let rand = Math.floor(Math.random() * 10000)
      let saveUrl = '_doc/' + rand + 'a.jpg'
      
      // 保存bitmap到临时文件
      bitmap.save(saveUrl, {}, function(i) {
        // 保存到相册
        uni.saveImageToPhotosAlbum({
          filePath: i.target,
          success: function() {
            console.log('保存到相册成功')
            uni.hideLoading()
            uni.showToast({
              title: t('iosInstall.screenshotSuccess'),
              icon: 'success'
            })
          },
          fail: function(error) {
            console.error('保存到相册失败:', error)
            uni.hideLoading()
            showScreenshotError()
          }
        })
        
        // 销毁Bitmap图片
        bitmap.clear()
      })
    })
  } catch (error) {
    console.error('备用截图方案失败:', error)
    uni.hideLoading()
    showScreenshotError()
  }
  // #endif
  // #ifdef H5
  // H5环境下显示提示
  uni.hideLoading()
  uni.showToast({
    title: t('iosInstall.screenshotNotAvailable'),
    icon: 'none'
  })
  // #endif
}

// 保存base64图片到相册
const saveBase64ToPhotosAlbum = (dataURL) => {
  try {
    // 方法1：尝试使用blob URL保存
    try {
      // 将base64转换为blob
      const byteString = atob(dataURL.split(',')[1])
      const mimeString = dataURL.split(',')[0].split(':')[1].split(';')[0]
      const ab = new ArrayBuffer(byteString.length)
      const ia = new Uint8Array(ab)
      
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i)
      }
      
      const blob = new Blob([ab], { type: mimeString })
      const tempUrl = URL.createObjectURL(blob)
      
      // 保存到相册
      uni.saveImageToPhotosAlbum({
        filePath: tempUrl,
        success: function() {
          console.log('保存到相册成功')
          uni.hideLoading()
          uni.showToast({
            title: t('iosInstall.screenshotSuccess'),
            icon: 'success'
          })
          
          // 清理临时URL
          URL.revokeObjectURL(tempUrl)
        },
        fail: function(error) {
          console.error('blob URL保存失败，尝试base64方式:', error)
          // 清理临时URL
          URL.revokeObjectURL(tempUrl)
          // 尝试方法2
          saveBase64Directly(dataURL)
        }
      })
    } catch (blobError) {
      console.error('blob转换失败，尝试base64方式:', blobError)
      // 尝试方法2
      saveBase64Directly(dataURL)
    }
  } catch (error) {
    console.error('保存base64图片失败:', error)
    uni.hideLoading()
    showScreenshotError()
  }
}

// 直接保存base64图片（备用方法）
const saveBase64Directly = (dataURL) => {
  try {
    // 在uni-app环境中，使用uni.saveImageToPhotosAlbum保存图片
    // #ifdef H5
    // H5环境下使用传统方法
    if (typeof document !== 'undefined' && document.body) {
      const link = document.createElement('a')
      link.download = t('iosInstall.screenshotFileName') + '_' + new Date().getTime() + '.png'
      link.href = dataURL
      
      // 触发下载
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      console.log('图片下载成功')
      uni.hideLoading()
      uni.showToast({
        title: t('iosInstall.imageDownloaded'),
        icon: 'success'
      })
    } else {
      // 如果document.body不存在，使用uni-app的保存方法
      uni.saveImageToPhotosAlbum({
        filePath: dataURL,
        success: () => {
          console.log('图片保存成功')
          uni.hideLoading()
          uni.showToast({
            title: t('iosInstall.imageDownloaded'),
            icon: 'success'
          })
        },
        fail: (error) => {
          console.error('保存图片失败:', error)
          uni.hideLoading()
          showScreenshotError()
        }
      })
    }
    // #endif
    
    // #ifndef H5
    // 非H5环境直接使用uni-app的保存方法
    uni.saveImageToPhotosAlbum({
      filePath: dataURL,
      success: () => {
        console.log('图片保存成功')
        uni.hideLoading()
        uni.showToast({
          title: t('iosInstall.imageDownloaded'),
          icon: 'success'
        })
      },
      fail: (error) => {
        console.error('保存图片失败:', error)
        uni.hideLoading()
        showScreenshotError()
      }
    })
    // #endif
  } catch (error) {
    console.error('直接保存失败:', error)
    uni.hideLoading()
    showScreenshotError()
  }
}

// 显示截图错误
const showScreenshotError = () => {
  uni.hideLoading()
  uni.showToast({
    title: t('iosInstall.screenshotError'),
    icon: 'error'
  })
}

// 二维码图片加载成功事件
const onQrCodeLoad = () => {
  console.log('二维码图片加载成功')
  qrCodeLoaded.value = true
}
// 二维码图片加载失败事件
const onQrCodeError = (e) => {
  console.warn(t('iosInstall.qrCodeLoadFailed'), e.detail.message)
  // 尝试直接截图，如果二维码图片加载失败
  uni.hideLoading()
  uni.showToast({
    title: t('iosInstall.qrCodeError'),
    icon: 'none'
  })
  // 降级方案：直接截图
  performScreenshot()
}

// 初始化默认选中第一个版本
const initializeDefaultVersion = () => {
  if (iosVersions.value.length > 0 && !selectedVersion.value) {
    selectedVersion.value = iosVersions.value[0]
  }
}

// 监听visible变化，初始化数据
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    await fetchSimInstructions()
    initializeDefaultVersion()
  }
})

// 监听iOS版本数据变化，确保有数据时设置默认值
watch(() => iosVersions.value, (newVersions) => {
  if (newVersions.length > 0 && !selectedVersion.value) {
    selectedVersion.value = newVersions[0]
  }
}, { immediate: true })

// 组件挂载时初始化默认版本并拉取数据（若已可见）
onMounted(() => {
  const capabilities = getNativeEsimCapabilities()
  nativeAndroidHost.value = capabilities.platform === 'android'
  nativeProvisioningAvailable.value = nativeAndroidHost.value && isNativeProvisioningAvailable()
  usbCcidAvailable.value = nativeAndroidHost.value && capabilities.usbCcid === true
  removeNativeEsimListener = onNativeEsimEvent(handleNativeEsimEvent)

  initializeDefaultVersion()
  if (props.visible) {
    fetchSimInstructions()
  }
})

onUnmounted(() => {
  if (removeNativeEsimListener) removeNativeEsimListener()
})
</script>
<style lang="scss" scoped>
.modal-overlay-iosinstall {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
  /* 为iPhone状态栏预留空间 */
  padding-top: max(env(safe-area-inset-top, max(4vh, 2rem)), max(4vh, 2rem));
}

.modal-content-iosinstall {
  background: white;
  width: 100%;
  // max-height: 90vh;
  max-height: 100vh;
  overflow-y: auto;
  // padding-bottom: max(10vh, 5rem);
  scroll-behavior: smooth;
}

.modal-header-iosinstall {
  display: flex;
  justify-content: space-between;
  align-items: center;
  // padding: max(2vh, 1rem) max(4vw, 1.5rem);
  padding: max(0.5vh, 0.25rem) max(4vw, 1.5rem);
  // background: #0f1b3f;
  // color: white;
  background: white;
  color: #1a1a1a;
  /* 为iPhone状态栏预留额外空间 */
  margin-top: env(safe-area-inset-top, 0);
}

.header-left, .header-right {
  display: flex;
  align-items: center;
}

.back-icon, .more-icon {
  font-size: max(4vw, 1.5rem);
  font-weight: bold;
}

.header-title {
  font-size: max(3.5vw, 1.25rem);
  font-weight: 600;
}

.install-method-tabs {
  display: flex;
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  gap: max(1vw, 0.5rem);
}

.tab-item {
  flex: 1;
  padding: max(1vh, 0.5rem) max(2vw, 1rem);
  border-radius: max(1vh, 0.5rem);
  background: white;
  border: 1px solid #e0e0e0;
  text-align: center;
  transition: all 0.3s ease;
  
  &.active {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
  }
}
.tab-item.active .tab-text{
  color: white;
}

.tab-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 500;
}

.warning-banner {
  background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%);
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  margin: 0 max(4vw, 1.5rem);
  border-radius: max(1vh, 0.5rem);
  position: relative;
}

.warning-text {
  color: white;
  font-size: max(2.5vw, 0.875rem);
  font-weight: 500;
  line-height: 1.4;
}

.step-section {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
  border-bottom: 1px solid #f0f0f0;
}

.dropdown-container {
  position: relative;
}

.step-title {
  font-size: max(3vw, 1rem);
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: max(1vh, 0.5rem);
  display: block;
}

.ios-version-dropdown {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(2vh, 1rem);
  background: #f8f9fa;
  border-radius: max(1vh, 0.5rem);
  margin-bottom: max(1vh, 0.5rem);
  cursor: pointer;
  border: 1px solid #e0e0e0;
  box-shadow: 0 max(0.25vh, 0.125rem) max(1vh, 0.5rem) rgba(0, 0, 0, 0.1);
}

.dropdown-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
}

.dropdown-arrow {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

.step-description {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.4;
}

.version-dropdown-card {
  position: absolute;
  top: calc(100% + max(1vh, 0.5rem));
  left: 0;
  right: 0;
  background: white;
  border-radius: max(1.5vh, 0.75rem);
  overflow: hidden;
  box-shadow: 0 max(0.5vh, 0.25rem) max(2vh, 1rem) rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.dropdown-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(2vh, 1rem) max(3vw, 1.25rem);
}

.dropdown-title {
  font-size: max(2.8vw, 1rem);
  font-weight: 600;
  color: #1a1a1a;
}

.dropdown-chevron {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

.dropdown-separator {
  height: 1px;
  background: #e0e0e0;
  margin: 0 max(3vw, 1.25rem);
}

.dropdown-options {
  padding: max(1vh, 0.5rem) 0;
}

.dropdown-option {
  padding: max(1.5vh, 0.75rem) max(3vw, 1.25rem);
  transition: background-color 0.2s ease;
  
  &:active {
    background: #f8f9fa;
  }
}

.option-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  line-height: 1.4;
}

.qr-section {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.qr-content-wrapper {
  padding: max(2vh, 1rem);
  border: 1px solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
  box-shadow: 0 max(0.25vh, 0.125rem) max(1vh, 0.5rem) rgba(0, 0, 0, 0.1);
  background: #f8f9fa;
}

.qr-code-container {
  // background: white;
  // padding: max(3vh, 1.5rem);
  // border-radius: max(1vh, 0.5rem);
  // border: 1px solid #e0e0e0;
  // box-shadow: 0 max(0.25vh, 0.125rem) max(1vh, 0.5rem) rgba(0, 0, 0, 0.1);

  text-align: center;
  padding: max(1vh, 0.5rem);
}

.qr-code-image {
  width: max(40vw, 12rem);
  height: max(40vw, 12rem);
  object-fit: contain;
}

.qr-description {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  text-align: center;
  line-height: 1.4;
}

.qr-actions {
  display: flex;
  gap: max(2vw, 1rem);
  justify-content: center;
}

.action-btn {
  padding: max(1vh, 0.5rem) max(3vw, 1.5rem);
  border: 1px solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
  background: white;
}

.btn-text {
  font-size: max(2vw, 1rem);
}

.manual-section {
  display: flex;
  flex-direction: column;
  // gap: max(2vh, 1rem);
}

.manual-content-wrapper {
  padding: max(2vh, 1rem);
  border: 1px solid #e0e0e0;
  border-radius: max(1vh, 0.5rem);
  box-shadow: 0 max(0.25vh, 0.125rem) max(1vh, 0.5rem) rgba(0, 0, 0, 0.1);
  background: #f8f9fa;
}

.manual-info-card {
  // background: #f8f9fa;
  // padding: max(2vh, 1rem);
  // border-radius: max(1vh, 0.5rem);
  // border: 1px solid #e0e0e0;
  // box-shadow: 0 max(0.25vh, 0.125rem) max(1vh, 0.5rem) rgba(0, 0, 0, 0.1);
  border-radius: max(1vh, 0.5rem);
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: max(0.5vh, 0.25rem);
}

.info-label {
  font-size: max(2vw, 0.75rem);
  color: #666;
}

.copy-icon {
  font-size: max(2.5vw, 0.875rem);
  color: #0f1b3f;
  cursor: pointer;
}

.info-value {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 500;
  margin-bottom: max(1vh, 0.5rem);
  display: block;
}

.manual-description {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
  line-height: 1.4;
}

.network-info-card {
  background: #f8f9fa;
  padding: max(2vh, 1rem);
  border-radius: max(1vh, 0.5rem);
}

.network-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: max(1vh, 0.5rem);
}

.network-label {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 500;
}

.info-icon {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

.apn-section, .roaming-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: max(1vh, 0.5rem);
}

.apn-label, .roaming-label {
  font-size: max(2.5vw, 0.875rem);
  color: #666;
}

.apn-value, .roaming-value {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 500;
}

.bottom-actions {
  padding: max(2vh, 1rem) max(4vw, 1.5rem);
}

.step-by-step-btn {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  padding: max(2vh, 1rem);
  border-radius: max(1vh, 0.5rem);
  text-align: center;
  transition: all 0.3s ease;
  
  &:active {
    transform: scale(0.98);
  }
}

.steps-container {
  margin-top: max(2vh, 1rem);
}

.step-item {
  display: flex;
  gap: max(1vw, 0.5rem);
  margin-bottom: max(1.5vh, 0.75rem);
  align-items: flex-start;
}

.step-number {
  background: #725ab8;
  color: white;
  width: max(3vw, 1.25rem);
  height: max(3vw, 1.25rem);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: max(2vw, 0.75rem);
  font-weight: 600;
  flex-shrink: 0;
}

.step-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  line-height: 1.5;
  flex: 1;
}

/* 更多菜单样式 */
.more-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  z-index: 2000;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding-top: max(12vh, 6rem);
  padding-right: max(4vw, 1.5rem);
}

.more-menu-content {
  background: white;
  border-radius: max(1vh, 0.5rem);
  overflow: hidden;
  box-shadow: 0 max(0.5vh, 0.25rem) max(2vh, 1rem) rgba(0, 0, 0, 0.2);
  max-width: max(60vw, 16rem);
  width: max(60vw, 16rem);
  margin: 0;
}

.more-menu-header {
  padding: max(1vh, 0.5rem) max(3vw, 1.5rem);
  text-align: center;
}

.more-menu-title {
  font-size: max(1.5vw, 0.75rem);
  color: #1a1a1a;
  font-weight: 500;
  line-height: 1.4;
}

.more-menu-separator {
  height: 1px;
  background: #e0e0e0;
  margin: 0;
}

.more-menu-options {
  padding: 0 0 0.5rem;
}

.more-menu-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: max(1vh, 0.5rem) max(3vw, 1.5rem);
  transition: background-color 0.2s ease;
  
  &:active {
    background: #f8f9fa;
  }
}

.option-text {
  font-size: max(2.5vw, 0.875rem);
  color: #1a1a1a;
  font-weight: 500;
}

.option-icon {
  font-size: max(2.5vw, 0.875rem);
  color: #667eea;
  display: flex;
  align-items: center;
}


/* 响应式设计 */
@media screen and (max-width: 350px) {
  .modal-content-iosinstall {
    max-height: 100vh;
    /* 小屏幕设备上的iPhone状态栏处理 */
    padding-top: max(env(safe-area-inset-top, max(3vh, 1.5rem)), max(3vh, 1.5rem));
  }
  
  .modal-header-iosinstall {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
    /* 小屏幕设备上的iPhone状态栏处理 */
    margin-top: env(safe-area-inset-top, 0);
  }
  
  .install-method-tabs {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
  
  .step-section {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
  
  .bottom-actions {
    padding: max(1.5vh, 0.75rem) max(3vw, 1rem);
  }
  
  .more-menu-content {
    max-width: max(70vw, 14rem);
    width: max(70vw, 14rem);
    margin: 0;
  }
  
  .more-menu-header {
    padding: max(1.5vh, 0.75rem) max(2.5vw, 1.25rem);
  }
  
  .more-menu-option {
    padding: max(1.5vh, 0.75rem) max(2.5vw, 1.25rem);
  }
}

@media screen and (max-height: 700px) {
  .modal-content-iosinstall {
    // max-height: 95vh;
    max-height: 100vh;
    /* 低高度屏幕上的iPhone状态栏处理 */
    padding-top: max(env(safe-area-inset-top, max(3vh, 1.5rem)), max(3vh, 1.5rem));
  }
  
  .qr-code-image {
    width: max(35vw, 10rem);
    height: max(35vw, 10rem);
  }
  
  .more-menu-content {
    max-height: max(60vh, 20rem);
    overflow-y: auto;
  }
}
</style> 


<style lang="scss" scoped>
.native-provisioning-card {
  margin-top: 24rpx;
  padding: 24rpx;
  border: 1rpx solid #e4dcf1;
  border-radius: 16rpx;
  background: #faf8ff;
}

.native-provisioning-title {
  display: block;
  color: #2c1b47;
  font-size: 28rpx;
  font-weight: 600;
}

.native-provisioning-description,
.native-provisioning-status {
  display: block;
  margin-top: 10rpx;
  color: #696273;
  font-size: 23rpx;
  line-height: 1.5;
}

.native-provisioning-button {
  margin-top: 18rpx;
  padding: 18rpx 22rpx;
  border-radius: 12rpx;
  background: linear-gradient(90deg, #764ba2, #9b6ec6);
  text-align: center;
}

.native-provisioning-button.disabled {
  opacity: 0.65;
}
</style>


<style lang="scss" scoped>
.android-embedded-esim-hint {
  display: block;
  margin: 18rpx 0;
  padding: 18rpx;
  border-radius: 12rpx;
  background: #f4f8ff;
  color: #44546a;
  font-size: 23rpx;
  line-height: 1.55;
}
</style>


<style lang="scss" scoped>
.usb-ccid-button {
  margin-top: 12rpx;
  background: linear-gradient(90deg, #445b7c, #5f7fa8);
}
</style>
