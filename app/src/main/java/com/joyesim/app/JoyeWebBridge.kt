package com.joyesim.app

import android.webkit.JavascriptInterface
import com.joyesim.app.euicc.usb.UsbCcidPermissionRequester
import org.json.JSONObject

/**
 * Narrow, fail-closed WebView bridge for eSIM provisioning.
 *
 * The recovered project did not contain the original provisioning worker implementation. Until
 * that worker is restored, the bridge advertises QR fallback only and never reports a fake install.
 */
class JoyeWebBridge(
    private val activity: MainActivity,
    private val usbPermissionRequester: UsbCcidPermissionRequester,
    private val eventDispatcher: (String) -> Unit
) {
    @JavascriptInterface
    fun getCapabilities(): String = JSONObject()
        .put("platform", "android")
        .put("removableEuicc", false)
        .put("usbCcid", false)
        .put("embeddedEuiccDirectDownload", false)
        .put("activationCodeQrFallback", true)
        .toString()

    @JavascriptInterface
    fun startRemovableProvisioning(activationCode: String?, confirmationCode: String?, imei: String?): String = unavailable("removable")

    @JavascriptInterface
    fun startUsbCcidProvisioning(activationCode: String?, confirmationCode: String?, imei: String?): String = unavailable("USB CCID")

    @JavascriptInterface
    fun dispose() = Unit

    private fun unavailable(kind: String): String = JSONObject()
        .put("accepted", false)
        .put("status", "unavailable")
        .put("message", "$kind eSIM provisioning is not available in this restored build; use QR installation.")
        .toString()

    companion object {
        const val INTERFACE_NAME = "JoyeESIM"
    }
}
