# JoyeSIM Android — iOS-compatible lite

This branch is the lightweight Android storefront aligned with the JoyeSIM iOS experience. It keeps email registration/sign-in, package browsing, purchase flow, Stripe PaymentSheet checkout, QR-code installation instructions, and manual SM-DP+ address/activation-code instructions. Existing third-party login implementations remain in source but their entry points stay hidden.

The lite branch intentionally has no eUICC provisioning, removable eSIM-card writing, USB CCID writing, or lpac integration. Android users install a purchased plan through the QR code or the manual instructions supplied by the backend; the app does not write directly to a handset eSIM or an external card.

## Repository layout

- `app/` — Kotlin Android host, WebView shell, and Stripe bridge.
- `uniapp_source_v2/` — UniApp/Vue storefront source and H5 bundle inputs.
- `native-bridge/` — payment and installation-instruction helpers.
- `backend/` — Node.js/Express backend source.

## App icon

The Android launcher icon uses the existing `uniapp_source_v2/src/static/img/logo.png` JoyeSIM logo, resized into the standard `mipmap-mdpi` through `mipmap-xxxhdpi` buckets so its visual identity matches the iOS logo asset already used by the project.

## Build on Windows

Use JDK 17, Android SDK Platform 36, and Android SDK Build-Tools installed through Android Studio. From PowerShell at the repository root:

```powershell
.\gradlew.bat :app:assembleDebug
```

If PowerShell displays the wrapper command incorrectly after copying, use the literal command `.\gradlew.bat :app:assembleDebug` with the two characters `.` and `\` before `gradlew.bat` (the line above is intended to render as `.\gradlew.bat` in plain text).

For a release build, configure the signing values in local Gradle properties or CI secrets and run:

```powershell
.\gradlew.bat :app:assembleRelease
```

Do not commit keystores, passwords, backend secrets, Stripe secret keys, or local SDK paths. The app uses the production API configured by the storefront; network access and valid Stripe publishable-key configuration are required at runtime. The H5 bundle is packaged under `app/src/main/assets/`, so rebuild the UniApp H5 source and synchronize those assets before an Android build whenever storefront source changes.

## Checkout diagnostics and regression tests

The current checkout displays `CHECKOUT-20261203-2`, native Stripe bridge availability, and the active payment stage. Failures appear in a scrollable dialog with a stable error code (for example `DEVICE_NOT_CONFIRMED`, `HTTP_500`, `BRIDGE_UNAVAILABLE`, or `NATIVE_PRESENT_REJECTED`). Payment client secrets, keys, tokens, email addresses, and card-number-like values are redacted. This is a temporary troubleshooting UI; absence of the marker on a device means its packaged H5 is not this revision.

Package selection and checkout have separate action bars: the package action bar is removed while checkout is open. Both bars occupy normal flex layout space. Checkout measures the visible `.uni-tabbar` rather than assuming its height is 60px (the outer `uni-tabbar` shell is not the visible bar).

No checkout request is automatically retried. A request/verification timeout or unconfirmed native payment result requires checking existing orders before another payment attempt. API bridge calls are still synchronous and can block WebView updates until their native network timeout; the diagnostic stage is rendered before those calls where possible.

For offline UI regression, serve `uniapp_source_v2/dist/build/h5/` or `app/src/main/assets/` on localhost and run `python3 tests/checkout_regression.py --url http://127.0.0.1:8765/`. The test requires Python Playwright and Chromium at `/usr/bin/chromium` and mocks all backend and native payment calls. External requests are denied: no production order or charge is created. It covers phone viewport geometry, click hit-testing, missing selection/confirmation/bridge, API errors, timeout handling, payment-sheet failure/cancel, response envelopes, and verification only after simulated payment completion.
