package com.joyesim.app

import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Gravity
import android.view.View
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import com.joyesim.app.euicc.provisioning.JoyeProvisioningService
import com.joyesim.app.euicc.usb.UsbCcidPermissionRequester
import com.stripe.android.PaymentConfiguration
import com.stripe.android.paymentsheet.PaymentSheet
import com.stripe.android.paymentsheet.PaymentSheetResult
import org.json.JSONObject

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var usbPermissionRequester: UsbCcidPermissionRequester
    private lateinit var webBridge: JoyeWebBridge
    private lateinit var paymentSheet: PaymentSheet
    private var pendingPaymentRequestId: String? = null
    private lateinit var startupOverlay: LinearLayout
    private lateinit var startupTitle: TextView
    private lateinit var startupDetail: TextView
    private val mainHandler = Handler(Looper.getMainLooper())

    private val startupTimeout = Runnable {
        if (::startupOverlay.isInitialized && startupOverlay.visibility == View.VISIBLE) {
            startupTitle.text = getString(R.string.web_load_failed_title)
            startupDetail.text = getString(R.string.web_load_failed_detail)
            startupOverlay.isClickable = true
        }
    }

    private val provisioningEventReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action != JoyeProvisioningService.ACTION_STATUS_EVENT) return
            intent.getStringExtra(JoyeProvisioningService.EXTRA_EVENT_JSON)?.let(::dispatchNativeEvent)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            // UniApp H5 emits absolute /static/... URLs. Map them to the packaged assets as well
            // as /assets/... so Lottie JSON, images and fonts work inside the local WebView.
            .addPathHandler("/static/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        ContextCompat.registerReceiver(
            this,
            provisioningEventReceiver,
            IntentFilter(JoyeProvisioningService.ACTION_STATUS_EVENT),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        usbPermissionRequester = UsbCcidPermissionRequester(this)
        webBridge = JoyeWebBridge(this, usbPermissionRequester, ::dispatchNativeEvent)
        paymentSheet = PaymentSheet(this, ::onStripePaymentSheetResult)

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mediaPlaybackRequiresUserGesture = true
            settings.userAgentString = "${settings.userAgentString} JoyeSIM-Android/1.1.9"

            addJavascriptInterface(webBridge, JoyeWebBridge.INTERFACE_NAME)
            addJavascriptInterface(
                JoyeApiBridge(this@MainActivity.applicationContext),
                JoyeApiBridge.INTERFACE_NAME
            )
            addJavascriptInterface(JoyeRuntimeBridge(::onWebAppReady), JoyeRuntimeBridge.INTERFACE_NAME)
            addJavascriptInterface(JoyePaymentBridge(this@MainActivity), JoyePaymentBridge.INTERFACE_NAME)
            webViewClient = LocalContentClient(assetLoader)
            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                    Log.d(
                        "JoyeSIM-WebView",
                        "${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})"
                    )
                    return true
                }
            }
        }

        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)

        val root = FrameLayout(this)
        root.addView(webView, FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        startupOverlay = createStartupOverlay()
        root.addView(startupOverlay, FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        setContentView(root)
        loadLocalApp()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }

    override fun onDestroy() {
        mainHandler.removeCallbacks(startupTimeout)
        webBridge.dispose()
        usbPermissionRequester.close()
        runCatching { unregisterReceiver(provisioningEventReceiver) }
        webView.removeJavascriptInterface(JoyeWebBridge.INTERFACE_NAME)
        webView.removeJavascriptInterface(JoyeApiBridge.INTERFACE_NAME)
        webView.removeJavascriptInterface(JoyeRuntimeBridge.INTERFACE_NAME)
        webView.removeJavascriptInterface(JoyePaymentBridge.INTERFACE_NAME)
        webView.destroy()
        super.onDestroy()
    }

    private fun createStartupOverlay(): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.WHITE)
            setPadding(dp(32), dp(24), dp(32), dp(24))
            isClickable = true
            isFocusable = true
            setOnClickListener { loadLocalApp() }

            startupTitle = TextView(context).apply {
                text = getString(R.string.web_loading_title)
                setTextColor(Color.rgb(42, 34, 58))
                textSize = 20f
                gravity = Gravity.CENTER
            }
            startupDetail = TextView(context).apply {
                text = getString(R.string.web_loading_detail)
                setTextColor(Color.rgb(98, 92, 108))
                textSize = 14f
                gravity = Gravity.CENTER
                setPadding(0, dp(12), 0, 0)
            }
            addView(startupTitle, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
            addView(startupDetail, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        }
    }

    private fun loadLocalApp() {
        startupOverlay.visibility = View.VISIBLE
        startupTitle.text = getString(R.string.web_loading_title)
        startupDetail.text = getString(R.string.web_loading_detail)
        startupOverlay.isClickable = false
        mainHandler.removeCallbacks(startupTimeout)
        mainHandler.postDelayed(startupTimeout, STARTUP_TIMEOUT_MS)
        webView.loadUrl(LOCAL_APP_URL)
    }

    private fun onWebAppReady() {
        runOnUiThread {
            mainHandler.removeCallbacks(startupTimeout)
            if (::startupOverlay.isInitialized) startupOverlay.visibility = View.GONE
        }
    }

    internal fun presentStripePaymentSheet(request: StripePaymentRequest) {
        runOnUiThread {
            if (pendingPaymentRequestId != null) {
                dispatchPaymentEvent(request.requestId, "failed", "A payment is already in progress")
                return@runOnUiThread
            }

            try {
                PaymentConfiguration.init(applicationContext, request.publishableKey)
                pendingPaymentRequestId = request.requestId
                paymentSheet.presentWithPaymentIntent(
                    request.paymentIntentClientSecret,
                    PaymentSheet.Configuration.Builder(request.merchantDisplayName)
                        // eSIM fulfillment is immediate; do not offer delayed notification methods.
                        .allowsDelayedPaymentMethods(false)
                        .build()
                )
            } catch (error: Exception) {
                pendingPaymentRequestId = null
                dispatchPaymentEvent(
                    request.requestId,
                    "failed",
                    error.message ?: "Unable to present the secure payment sheet"
                )
            }
        }
    }

    private fun onStripePaymentSheetResult(result: PaymentSheetResult) {
        val requestId = pendingPaymentRequestId ?: return
        pendingPaymentRequestId = null
        when (result) {
            is PaymentSheetResult.Completed -> dispatchPaymentEvent(requestId, "completed")
            is PaymentSheetResult.Canceled -> dispatchPaymentEvent(requestId, "canceled")
            is PaymentSheetResult.Failed -> dispatchPaymentEvent(
                requestId,
                "failed",
                result.error.message ?: "The secure payment sheet could not complete"
            )
        }
    }

    private fun dispatchPaymentEvent(requestId: String, status: String, message: String? = null) {
        val event = JSONObject()
            .put("type", "stripe_payment")
            .put("requestId", requestId)
            .put("status", status)
        if (!message.isNullOrBlank()) event.put("message", message)
        dispatchNativeEvent(event.toString())
    }

    private fun dispatchNativeEvent(event: String) {
        runOnUiThread {
            if (::webView.isInitialized) {
                val escaped = JSONObject.quote(event)
                webView.evaluateJavascript(
                    "window.JoyeSIMNative && window.JoyeSIMNative.onNativeEvent($escaped);",
                    null
                )
            }
        }
    }

    private inner class LocalContentClient(
        private val loader: WebViewAssetLoader
    ) : WebViewClient() {
        override fun shouldInterceptRequest(
            view: WebView,
            request: WebResourceRequest
        ): WebResourceResponse? = loader.shouldInterceptRequest(request.url)

        override fun onPageFinished(view: WebView, url: String) {
            super.onPageFinished(view, url)
            Log.d("JoyeSIM-WebView", "Loaded local page: $url")
            if (url.startsWith(LOCAL_APP_DOCUMENT_URL)) {
                // The local HTML document and its module entry have loaded. Do not keep a native
                // splash screen over an otherwise usable page just because app lifecycle hooks are delayed.
                mainHandler.postDelayed(::onWebAppReady, 250)
            }
        }

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            if (url.host == LOCAL_HOST) return false
            return try {
                startActivity(Intent(Intent.ACTION_VIEW, url))
                true
            } catch (_: Exception) {
                true
            }
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    companion object {
        private const val LOCAL_HOST = "appassets.androidplatform.net"
        private const val LOCAL_APP_DOCUMENT_URL = "https://appassets.androidplatform.net/assets/index.html"
        // UniApp H5 uses hash routing; make the initial route explicit for WebView.
        private const val LOCAL_APP_URL = "$LOCAL_APP_DOCUMENT_URL#/"
        private const val STARTUP_TIMEOUT_MS = 12_000L
    }
}
