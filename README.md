# JoyeSIM Android

JoyeSIM Android app with the UniApp storefront, native Stripe checkout, and removable eSIM/USB CCID support through the LGPL `lpac-jni` library.

## Repository layout

- `app/` — Kotlin Android host and native bridges.
- `libs/lpac-jni/` — lpac JNI library used for removable eSIM operations.
- `uniapp_source_v2/` — UniApp/Vue storefront source and H5 bundle inputs.
- `backend/` — Node.js/Express backend source.
- `native-bridge/` — Android-facing UniApp bridge helpers.

## Sign-in behavior

The current app exposes email registration and email/password sign-in only. Existing Apple and other provider implementations are retained in source for compatibility and future re-enablement, but their login UI entry points are hidden with a UI feature flag.

## Build

The Android project requires JDK 17, Android SDK 36, and the Android NDK required by `libs/lpac-jni`. Build with:

```bash
./gradlew :app:assembleDebug
```

Build-time signing, backend secrets, Stripe publishable keys, and deployment credentials must be supplied through local configuration or CI secrets and are intentionally not committed.
