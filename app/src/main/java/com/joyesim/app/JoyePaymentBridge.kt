package com.joyesim.app

import android.webkit.JavascriptInterface
import org.json.JSONObject

/**
 * Narrow bridge for presenting Stripe PaymentSheet from the packaged JoyeSIM WebView.
 * Payment credentials are created by the JoyeSIM backend. Only Stripe publishable keys and
 * PaymentIntent client secrets are accepted; Stripe secret keys are never present in the app.
 */
class JoyePaymentBridge(
    private val activity: MainActivity
) {
    @JavascriptInterface
    fun presentPaymentSheet(serializedConfig: String?): String {
        return try {
            val config = JSONObject(serializedConfig.orEmpty())
            val requestId = config.requiredString("requestId")
            val publishableKey = config.requiredString("publishableKey")
            val paymentIntentClientSecret = config.requiredString("paymentIntentClientSecret")
            val merchantDisplayName = config.optString("merchantDisplayName", DEFAULT_MERCHANT_NAME)
                .trim()
                .ifBlank { DEFAULT_MERCHANT_NAME }

            require(publishableKey.startsWith("pk_")) { "Invalid Stripe publishable key" }
            require(paymentIntentClientSecret.contains("_secret_")) { "Invalid PaymentIntent client secret" }

            activity.presentStripePaymentSheet(
                StripePaymentRequest(
                    requestId = requestId,
                    publishableKey = publishableKey,
                    paymentIntentClientSecret = paymentIntentClientSecret,
                    merchantDisplayName = merchantDisplayName
                )
            )
            JSONObject().put("accepted", true).put("requestId", requestId).toString()
        } catch (error: Exception) {
            JSONObject()
                .put("accepted", false)
                .put("message", error.message ?: "Unable to present payment sheet")
                .toString()
        }
    }

    private fun JSONObject.requiredString(name: String): String = optString(name).trim().also {
        require(it.isNotBlank()) { "Missing $name" }
    }

    companion object {
        const val INTERFACE_NAME = "JoyePayment"
        private const val DEFAULT_MERCHANT_NAME = "JoyeSIM"
    }
}

data class StripePaymentRequest(
    val requestId: String,
    val publishableKey: String,
    val paymentIntentClientSecret: String,
    val merchantDisplayName: String
)
