import test from 'node:test'
import assert from 'node:assert/strict'
import { parseInstructions, platformEntries, defaultEntryIndex, qrCodeUrl, manualInstallation, instructionSteps } from '../uniapp_source_v2/src/utils/installation-instructions.mjs'

const android = { installation_via_qr_code: { qr_code_url: 'https://qr.example.test/android' }, installation_manual: { smdp_address_and_activation_code: 'LPA:1$android.example.test$ANDROID-MOCK' } }
const ios = { version: null, installation_via_qr_code: { qr_code_url: 'https://qr.example.test/ios' }, installation_manual: { smdp_address: 'ios.example.test', activation_code: 'IOS-MOCK' }, direct_apple_installation_url: 'https://esimsetup.apple.com/mock' }
const instructions = { android: [android], ios: [ios] }

test('unwrap native request + backend + SDK wrappers', () => {
  for (const raw of [instructions, {instructions}, {data:{instructions}}, {success:true,data:{success:true,data:{data:{instructions}}}}]) assert.equal(parseInstructions(raw), instructions)
})
test('business failure never exposes included instructions', () => {
  assert.equal(parseInstructions({success:false,data:{instructions}}), null)
  assert.equal(parseInstructions({success:true,data:{success:false,data:{instructions}}}), null)
  assert.equal(parseInstructions({data:{error:'unavailable'}}), null)
})
test('Android QR and iOS QR remain distinct', () => {
  assert.equal(qrCodeUrl(platformEntries(instructions,'android')[0]), 'https://qr.example.test/android')
  assert.equal(qrCodeUrl(platformEntries(instructions,'ios')[0]), 'https://qr.example.test/ios')
})
test('missing platform does not fall back to another platform', () => {
  assert.deepEqual(platformEntries({ios:[ios]},'android'), [])
  assert.deepEqual(platformEntries(instructions,'windows'), [])
  assert.deepEqual(platformEntries({android:[null,12,'invalid',[]]},'android'), [])
})
test('Apple direct install link is never a QR fallback', () => {
  assert.equal(qrCodeUrl({direct_apple_installation_url:ios.direct_apple_installation_url}), '')
  assert.equal(qrCodeUrl({installation_via_qr_code:{qr_code_url:'javascript:alert(1)'}}), '')
  assert.equal(qrCodeUrl({installation_via_qr_code:{qr_code_url:'http://insecure.example.test/qr'}}), '')
})
test('Android combined LPA is preserved and split without using iOS data', () => {
  assert.deepEqual(manualInstallation(android), {combined:'LPA:1$android.example.test$ANDROID-MOCK',address:'android.example.test',activationCode:'ANDROID-MOCK',confirmationCode:''})
  assert.equal(manualInstallation({installation_manual:{smdp_address_and_activation_code:'LPA:1$host$code$confirm'}}).confirmationCode,'confirm')
})
test('separate genuine manual fields can form a combined activation string', () => {
  assert.deepEqual(manualInstallation(ios), {combined:'LPA:1$ios.example.test$IOS-MOCK',address:'ios.example.test',activationCode:'IOS-MOCK',confirmationCode:''})
  assert.equal(manualInstallation({installation_via_qr_code:{qr_code_data:'LPA:1$wrong$wrong'}}).combined, '')
  assert.equal(manualInstallation(null).combined, '')
})
test('iOS defaults to generic/current guide instead of oldest version', () => {
  assert.equal(defaultEntryIndex([{version:'15.0'},ios],'ios'),1)
  assert.equal(defaultEntryIndex([android,android],'android'),0)
})
test('steps are numbered in numeric order, invalid values omitted', () => {
  assert.deepEqual(instructionSteps({'10':'ten','2':'two','1':'one',bad:null}),['one','two','ten'])
  assert.deepEqual(instructionSteps(['one',null,'two']),['one','two'])
})
