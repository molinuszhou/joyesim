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

For a signed release AAB and a signed local-test APK, run the project-local release script (JDK 17/21; no change to system Java):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Build-Release.ps1
```

The Play application ID is `com.joyelleasia.esim`, version `1.2.0`, versionCode `105`; the internal Kotlin namespace remains `com.joyesim.app`. Credentials are generated and kept in the ignored, locally protected `.signing/` directory. The script reuses existing keys, signs both formats, verifies signatures/application metadata, and writes verified files to ignored `release-output/`. Back up the private signing directory securely; it is not present on GitHub. See [the Chinese release guide](docs/RELEASE_GUIDE.zh-CN.md) for key backup, Java selection, verification and Play App Signing instructions.

Do not commit keystores, passwords, backend secrets, Stripe secret keys, or local SDK paths. The app uses the production API configured by the storefront; network access and valid Stripe publishable-key configuration are required at runtime. The H5 bundle is packaged under `app/src/main/assets/`, so rebuild the UniApp H5 source and synchronize those assets before an Android build whenever storefront source changes.

## Checkout behavior and regression tests

Temporary version markers, bridge/stage status panels, detailed diagnostic dialogs, and API debug overlays have been removed after successful device verification. Normal validation, cancellation, and payment-failure messages remain, without technical codes, traces, or raw SDK/backend details. Payment response validation, credential redaction, timeouts, and duplicate-payment protection are retained.

Package selection and checkout have separate action bars: the package action bar is removed while checkout is open. Both bars occupy normal flex layout space. Checkout measures the visible `.uni-tabbar` rather than assuming its height is 60px (the outer `uni-tabbar` shell is not the visible bar).

No checkout request is automatically retried. A request/verification timeout or unconfirmed native payment result requires checking existing orders before another payment attempt. API bridge calls are still synchronous and can block WebView updates until their native network timeout; the normal loading state is given a chance to render before those calls where possible.

For offline UI regression, serve `uniapp_source_v2/dist/build/h5/` or `app/src/main/assets/` on localhost and run `python3 tests/checkout_regression.py --url http://127.0.0.1:8765/`. The test requires Python Playwright and Chromium at `/usr/bin/chromium` and mocks all backend and native payment calls. External requests are denied: no production order or charge is created. It covers phone viewport geometry, click hit-testing, missing selection/confirmation/bridge, API errors, timeout handling, payment-sheet failure/cancel, response envelopes, and verification only after simulated payment completion.
