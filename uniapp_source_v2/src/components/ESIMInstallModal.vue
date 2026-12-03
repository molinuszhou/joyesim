<template>
  <view v-if="visible" class="esim-install-overlay" @click="emit('close')">
    <view class="esim-install-panel" @click.stop>
      <view class="install-header">
        <button class="install-close" @click="emit('close')" :aria-label="t('common.back')">‹</button>
        <text class="install-title">{{ t('install.title') }}</text>
        <view class="header-spacer"></view>
      </view>
      <view class="install-scroll" ref="capturePanel">
        <view class="install-platform-tabs">
          <button v-for="platform in ['android', 'ios']" :key="platform" class="platform-tab"
            :class="{ active: selectedPlatform === platform }" :data-platform="platform"
            :aria-pressed="selectedPlatform === platform" @click="selectPlatform(platform)">
            {{ platform === 'android' ? 'Android' : 'iOS' }}
          </button>
        </view>
        <text class="install-warning">{{ t('install.warning') }}</text>
        <text v-if="loading" class="install-loading">{{ t('common.loading') }}</text>
        <view v-else-if="loadError" class="install-error" role="alert">
          <text>{{ loadError }}</text>
          <button class="install-retry" @click="loadInstructions">{{ t('common.retry') }}</button>
        </view>
        <view v-else-if="!entries.length" class="install-empty" role="status">
          <text>{{ t('install.noPlatformData') }}</text>
          <button class="install-retry" @click="loadInstructions">{{ t('common.retry') }}</button>
        </view>
        <template v-else>
          <view class="install-entry-picker">
            <text class="section-title">{{ t('install.selectGuide') }}</text>
            <text class="install-description">{{ t('install.selectGuideHint') }}</text>
            <view class="guide-options">
              <button v-for="(entry, index) in entries" :key="index" class="guide-option"
                :class="{ active: selectedIndex === index }" :data-guide-index="index"
                @click="selectEntry(index)">{{ entryLabel(entry, index) }}</button>
            </view>
          </view>
          <view class="install-method-tabs">
            <button class="method-tab" :class="{ active: installMethod === 'qr' }" data-method="qr"
              @click="installMethod = 'qr'">{{ t('iosInstall.qrCode') }}</button>
            <button class="method-tab" :class="{ active: installMethod === 'manual' }" data-method="manual"
              @click="installMethod = 'manual'">{{ t('iosInstall.manual') }}</button>
          </view>
          <view v-if="installMethod === 'qr'" class="install-qr-section">
            <template v-if="currentQrUrl">
              <image class="install-qr-image" :key="`${selectedPlatform}-${selectedIndex}-${currentQrUrl}`" :src="currentQrUrl" mode="aspectFit"
                crossorigin="anonymous" @load="qrLoaded = true" @error="qrFailed = true"></image>
              <text v-if="qrFailed" class="install-error" role="alert">{{ t('install.qrFailed') }}</text>
              <text class="install-description">{{ t('install.scanHint') }}</text>
              <button v-if="qrFailed" class="install-retry" @click="loadInstructions">{{ t('common.retry') }}</button>
              <button v-else class="install-share" :disabled="!qrLoaded || sharing" @click="shareQr">
                {{ t('iosInstall.shareQrCode') }}
              </button>
            </template>
            <view v-else class="install-missing-qr" role="status">{{ t('install.noQr') }}</view>
          </view>
          <view v-else class="install-manual-section">
            <text class="install-description">{{ selectedPlatform === 'android' ? t('install.androidManualHint') : t('install.iosManualHint') }}</text>
            <view v-if="manual.combined" class="credential-card" data-field="combined">
              <text class="credential-label">{{ t('install.fullActivationCode') }}</text>
              <text class="credential-value">{{ manual.combined }}</text>
              <button class="copy-button" @click="copyValue(manual.combined)">{{ t('iosInstall.copy') }}</button>
            </view>
            <view v-if="manual.address" class="credential-card" data-field="address">
              <text class="credential-label">{{ t('iosInstall.smdpAddress') }}</text>
              <text class="credential-value">{{ manual.address }}</text>
              <button class="copy-button" @click="copyValue(manual.address)">{{ t('iosInstall.copy') }}</button>
            </view>
            <view v-if="manual.activationCode" class="credential-card" data-field="activation">
              <text class="credential-label">{{ t('iosInstall.activationCode') }}</text>
              <text class="credential-value">{{ manual.activationCode }}</text>
              <button class="copy-button" @click="copyValue(manual.activationCode)">{{ t('iosInstall.copy') }}</button>
            </view>
            <view v-if="manual.confirmationCode" class="credential-card" data-field="confirmation">
              <text class="credential-label">{{ t('install.confirmationCode') }}</text>
              <text class="credential-value">{{ manual.confirmationCode }}</text>
              <button class="copy-button" @click="copyValue(manual.confirmationCode)">{{ t('iosInstall.copy') }}</button>
            </view>
            <view v-if="!manual.combined && !manual.address && !manual.activationCode" class="install-missing-manual" role="status">{{ t('install.noManual') }}</view>
          </view>
          <view v-if="steps.length" class="installation-steps">
            <text class="section-title">{{ t('install.steps') }}</text>
            <view v-for="(step, index) in steps" :key="index" class="step-row">
              <text class="step-number">{{ index + 1 }}</text><text class="step-text">{{ step }}</text>
            </view>
          </view>
          <view v-if="networkSteps.length || currentEntry?.network_setup?.apn_value" class="network-steps">
            <text class="section-title">{{ t('install.networkTitle') }}</text>
            <view v-if="currentEntry?.network_setup?.apn_value" class="credential-card" data-field="apn">
              <text class="credential-label">APN</text>
              <text class="credential-value">{{ currentEntry.network_setup.apn_value }}</text>
              <button class="copy-button" @click="copyValue(currentEntry.network_setup.apn_value)">{{ t('iosInstall.copy') }}</button>
            </view>
            <view v-for="(step, index) in networkSteps" :key="index" class="step-row">
              <text class="step-number">{{ index + 1 }}</text><text class="step-text">{{ step }}</text>
            </view>
          </view>
        </template>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { t, getLocale } from '@/utils/i18n.js'
import { getSimInstructionsByIccid } from '@/api/esim.js'
import { parseInstructions, platformEntries, defaultEntryIndex, qrCodeUrl, manualInstallation, instructionSteps } from '@/utils/installation-instructions.mjs'
import html2canvas from 'html2canvas'

const props = defineProps({
  visible: { type: Boolean, default: false },
  esimData: { type: Object, default: () => ({}) },
  initialPlatform: { type: String, default: 'android' }
})
const emit = defineEmits(['close'])
const selectedPlatform = ref('android')
const selectedIndex = ref(0)
const installMethod = ref('qr')
const instructions = ref(null)
const loading = ref(false)
const loadError = ref('')
const qrLoaded = ref(false)
const qrFailed = ref(false)
const sharing = ref(false)
const capturePanel = ref(null)
let requestEpoch = 0
const iccid = computed(() => props.esimData?.sims?.[0]?.iccid || props.esimData?.iccid || '')
const entries = computed(() => platformEntries(instructions.value, selectedPlatform.value))
const currentEntry = computed(() => entries.value[selectedIndex.value] || null)
const currentQrUrl = computed(() => qrCodeUrl(currentEntry.value))
const manual = computed(() => manualInstallation(currentEntry.value))
const steps = computed(() => instructionSteps(installMethod.value === 'qr'
  ? currentEntry.value?.installation_via_qr_code?.steps : currentEntry.value?.installation_manual?.steps))
const networkSteps = computed(() => instructionSteps(currentEntry.value?.network_setup?.steps))

function resetQr() { qrLoaded.value = false; qrFailed.value = false }
function selectPlatform(platform) {
  selectedPlatform.value = platform
  selectedIndex.value = defaultEntryIndex(entries.value, platform)
  resetQr()
}
function selectEntry(index) { selectedIndex.value = index; resetQr() }
function entryLabel(entry, index) {
  const model = typeof entry.model === 'string' ? entry.model : ''
  const version = typeof entry.version === 'string' ? entry.version : ''
  if (model || version) return `${model || (selectedPlatform.value === 'android' ? 'Android' : 'iOS')}${version ? ` ${version}` : ''}`
  return selectedPlatform.value === 'ios' ? t('install.otherIos') : `${t('install.androidGuide')} ${index + 1}`
}
async function loadInstructions() {
  const epoch = ++requestEpoch
  instructions.value = null
  loadError.value = ''
  resetQr()
  if (!iccid.value) { loadError.value = t('install.noIccid'); loading.value = false; return }
  const requestedIccid = iccid.value
  loading.value = true
  try {
    const result = await getSimInstructionsByIccid(requestedIccid)
    if (epoch !== requestEpoch || requestedIccid !== iccid.value || !props.visible) return
    const data = result?.success ? parseInstructions(result) : null
    if (!data) { loadError.value = t('install.loadFailed'); return }
    instructions.value = data
    selectedIndex.value = defaultEntryIndex(entries.value, selectedPlatform.value)
  } catch (_) {
    if (epoch === requestEpoch) loadError.value = t('install.loadFailed')
  } finally {
    if (epoch === requestEpoch) loading.value = false
  }
}
function copyValue(value) {
  if (!value || typeof value !== 'string') return
  uni.setClipboardData({ data: value,
    success: () => uni.showToast({ title: t('common.success'), icon: 'success' }),
    fail: () => uni.showToast({ title: t('common.operationFailed'), icon: 'none' }) })
}
async function shareQr() {
  if (!qrLoaded.value || qrFailed.value || !currentQrUrl.value || sharing.value) return
  sharing.value = true
  try {
    const target = capturePanel.value?.$el || capturePanel.value
    if (!target || typeof document === 'undefined') throw new Error('Screenshot unavailable')
    const canvas = await html2canvas(target, { useCORS: true, allowTaint: false, scale: 2, backgroundColor: '#ffffff',
      height: target.scrollHeight, windowHeight: target.scrollHeight })
    const dataUrl = canvas.toDataURL('image/png')
    const file = new File([await (await fetch(dataUrl)).blob()], `JoyeSIM-${selectedPlatform.value}-QR.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
    else {
      const link = document.createElement('a')
      link.href = dataUrl; link.download = file.name
      document.body.appendChild(link); link.click(); link.remove()
    }
  } catch (error) {
    if (error?.name !== 'AbortError') uni.showToast({ title: t('iosInstall.screenshotError'), icon: 'none' })
  } finally { sharing.value = false }
}
watch(installMethod, resetQr)
watch(() => [props.visible, iccid.value, getLocale()], ([visible]) => {
  if (!visible) { requestEpoch++; loading.value = false; instructions.value = null; resetQr(); return }
  selectedPlatform.value = props.initialPlatform === 'ios' ? 'ios' : 'android'
  selectedIndex.value = 0
  installMethod.value = 'qr'
  loadInstructions()
}, { immediate: true })
watch(() => props.initialPlatform, value => { if (props.visible) selectPlatform(value === 'ios' ? 'ios' : 'android') })
onUnmounted(() => { requestEpoch++ })
</script>

<style scoped lang="scss">
.esim-install-overlay { position: fixed; inset: 0; z-index: 11000; background: rgba(0,0,0,.5); display: flex; align-items: flex-end; padding-top: max(20px, env(safe-area-inset-top, 0px)); box-sizing: border-box; }
.esim-install-panel { background: #fff; color: #1a1a1a; width: 100%; max-height: 100%; display: flex; flex-direction: column; border-radius: 16px 16px 0 0; overflow: hidden; }
.install-header { display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; padding: 12px 16px; border-bottom: 1px solid #eee; }
.install-title { font-size: 18px; font-weight: 600; }
.install-close { width: 36px; height: 36px; line-height: 30px; padding: 0; margin: 0; font-size: 30px; background: transparent; color: #333; }
.header-spacer { width: 36px; }
.install-scroll { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; min-height: 0; padding: 16px 20px calc(28px + env(safe-area-inset-bottom, 0px)); }
.install-platform-tabs, .install-method-tabs { display: flex; gap: 10px; margin-bottom: 18px; }
.platform-tab, .method-tab, .guide-option, .install-retry, .install-share, .copy-button { border: 1px solid #ddd; border-radius: 10px; background: #fff; color: #222; margin: 0; font-size: 14px; line-height: 1.5; padding: 10px 14px; }
button::after { border: none; }
.platform-tab, .method-tab { flex: 1; }
.active { background: #7052ae; color: #fff; border-color: #7052ae; }
.install-warning { display: block; background: #fff3e9; border-radius: 10px; padding: 12px; color: #7c3e16; font-size: 13px; line-height: 1.6; margin-bottom: 20px; }
.install-description { display: block; color: #666; font-size: 13px; line-height: 1.6; margin: 8px 0 14px; }
.install-loading, .install-error, .install-empty, .install-missing-qr, .install-missing-manual { display: block; font-size: 14px; line-height: 1.7; padding: 14px 0; }
.install-error { color: #a32929; }
.install-retry { margin-top: 12px; }
.section-title { display: block; font-size: 16px; font-weight: 600; margin: 18px 0 10px; }
.guide-options { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 20px; }
.guide-option { font-size: 13px; max-width: 100%; white-space: normal; word-break: break-word; }
.install-qr-section { text-align: center; }
.install-qr-image { display: block; width: 220px; height: 220px; max-width: 100%; margin: 0 auto 16px; }
.install-share { margin: 0 auto 20px; max-width: 280px; }
.credential-card { padding: 14px; background: #f5f5f8; border-radius: 10px; margin: 12px 0; }
.credential-label { display: block; color: #666; font-size: 12px; margin-bottom: 8px; }
.credential-value { display: block; font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; word-break: break-word; user-select: text; }
.copy-button { font-size: 12px; padding: 5px 14px; margin-top: 10px; width: max-content; }
.step-row { display: flex; gap: 10px; padding: 10px 0; font-size: 14px; line-height: 1.65; }
.step-number { flex-shrink: 0; width: 24px; height: 24px; border-radius: 50%; background: #eee8f7; text-align: center; color: #604297; }
.step-text { flex: 1; min-width: 0; overflow-wrap: anywhere; white-space: pre-line; }
</style>
