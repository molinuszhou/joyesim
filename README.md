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
