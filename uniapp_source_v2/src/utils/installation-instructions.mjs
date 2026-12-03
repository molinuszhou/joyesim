// Only unwrap real API responses. Never fall back to bundled/sample eSIM credentials.
export function parseInstructions(raw) {
  let value = raw
  for (let depth = 0; depth < 7 && value && typeof value === 'object'; depth++) {
    if (value.success === false) return null
    const candidate = value.instructions || value
    if (candidate && (Array.isArray(candidate.android) || Array.isArray(candidate.ios))) return candidate
    value = value.data
  }
  return null
}

export function platformEntries(instructions, platform) {
  if (!['android', 'ios'].includes(platform)) return []
  const entries = instructions?.[platform]
  return Array.isArray(entries) ? entries.filter(entry => entry && typeof entry === 'object' && !Array.isArray(entry)) : []
}

export function defaultEntryIndex(entries, platform) {
  if (platform === 'ios') {
    const generic = entries.findIndex(entry => entry.version == null && entry.model == null)
    if (generic >= 0) return generic
  }
  return 0
}

const text = value => typeof value === 'string' ? value.trim() : ''

export function qrCodeUrl(entry) {
  const url = text(entry?.installation_via_qr_code?.qr_code_url)
  // Avoid insecure/malformed links and platform-specific direct installation URLs.
  return /^https:\/\//i.test(url) ? url : ''
}

export function manualInstallation(entry) {
  const manual = entry?.installation_manual || {}
  const suppliedCombined = text(manual.smdp_address_and_activation_code)
  const parts = suppliedCombined.split('$')
  const standard = parts[0] === 'LPA:1' && parts.length >= 3 && parts[1] && parts[2]
  const address = text(manual.smdp_address) || (standard ? parts[1] : '')
  const activationCode = text(manual.activation_code) || (standard ? parts[2] : '')
  const confirmationCode = text(manual.confirmation_code) || (standard ? parts[3] || '' : '')
  // Combine only this selected entry's genuine manual fields, never an iOS URL/QR fallback.
  const combined = suppliedCombined || (address && activationCode
    ? `LPA:1$${address}$${activationCode}${confirmationCode ? `$${confirmationCode}` : ''}` : '')
  return { address, activationCode, confirmationCode, combined }
}

export function instructionSteps(steps) {
  if (Array.isArray(steps)) return steps.filter(step => typeof step === 'string' && step.trim())
  if (!steps || typeof steps !== 'object') return []
  return Object.keys(steps).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map(key => steps[key]).filter(step => typeof step === 'string' && step.trim())
}
