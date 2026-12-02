package com.joyesim.app

import android.webkit.JavascriptInterface

/** Signals that the local UniApp document has finished loading. */
class JoyeRuntimeBridge(private val onReady: () -> Unit) {
    @JavascriptInterface
    fun onAppReady() {
        onReady()
    }

    companion object {
        const val INTERFACE_NAME = "JoyeRuntime"
    }
}
