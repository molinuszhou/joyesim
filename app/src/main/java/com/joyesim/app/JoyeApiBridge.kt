package com.joyesim.app

import android.content.Context
import android.webkit.JavascriptInterface
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.security.KeyStore
import java.security.SecureRandom
import java.security.cert.CertificateException
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.TrustManagerFactory
import javax.net.ssl.X509TrustManager

/**
 * A deliberately narrow bridge for the packaged JoyeSIM page. Requests may only target the
 * production JoyeSIM API path and use the Android HTTPS client rather than WebView fetch/CORS.
 *
 * The production API currently uses the Sectigo Public Server Authentication Root R46 hierarchy.
 * R46 is not present in every Android system trust store yet, so the client retains the system
 * trust store and additionally trusts only the verified R46 root embedded in this application.
 * OkHttp's default hostname verification remains enabled.
 */
class JoyeApiBridge(context: Context) {
    private val client = createClient(context.applicationContext)

    @JavascriptInterface
    fun request(serializedRequest: String?): String {
        val response = JSONObject()
        try {
            val envelope = JSONObject(serializedRequest.orEmpty())
            val method = envelope.optString("method", "GET").uppercase()
            require(method in ALLOWED_METHODS) { "Unsupported request method" }

            val path = envelope.optString("path")
            require(path.startsWith('/') && !path.startsWith("//") && !path.contains("..")) {
                "Invalid API path"
            }

            val requestBuilder = Request.Builder()
                .url(API_BASE_URL + path)
                .header("Accept", "application/json")
                .header("User-Agent", "JoyeSIM-Android/${BuildConfig.VERSION_NAME}")

            val headers = envelope.optJSONObject("headers")
            FORWARDED_HEADERS.forEach { header ->
                headers?.optString(header, "")?.takeIf { it.isNotBlank() }?.let { value ->
                    requestBuilder.header(header, value)
                }
            }

            val body = if (method in METHODS_WITH_BODY && envelope.has("body")) {
                envelope.getString("body").toRequestBody(JSON_MEDIA_TYPE)
            } else {
                null
            }
            requestBuilder.method(method, body)

            client.newCall(requestBuilder.build()).execute().use { httpResponse ->
                response.put("ok", true)
                response.put("statusCode", httpResponse.code)
                response.put("body", httpResponse.body?.string().orEmpty())
            }
        } catch (error: Exception) {
            response.put("ok", false)
            response.put("message", diagnosticMessage(error))
        }
        return response.toString()
    }

    private fun diagnosticMessage(error: Exception): String {
        val kind = error::class.java.simpleName.ifBlank { "NetworkException" }
        val detail = (error.message ?: "No detail")
            .replace(Regex("[\\r\\n]+"), " ")
            .take(MAX_ERROR_DETAIL_LENGTH)
        return "$kind: $detail"
    }

    companion object {
        const val INTERFACE_NAME = "JoyeApi"
        private const val API_BASE_URL = "https://www.joyelleasia.com/api"
        private const val CONNECT_TIMEOUT_SECONDS = 15L
        private const val READ_TIMEOUT_SECONDS = 30L
        private const val CALL_TIMEOUT_SECONDS = 40L
        private const val MAX_ERROR_DETAIL_LENGTH = 280
        private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()
        private val ALLOWED_METHODS = setOf("GET", "POST", "PUT", "PATCH", "DELETE")
        private val METHODS_WITH_BODY = setOf("POST", "PUT", "PATCH", "DELETE")
        private val FORWARDED_HEADERS = setOf("Authorization", "Accept-Language")

        private fun createClient(context: Context): OkHttpClient {
            val trustManager = CompositeX509TrustManager(
                systemTrustManager(),
                bundledSectigoR46TrustManager(context)
            )
            val sslContext = SSLContext.getInstance("TLS")
            sslContext.init(null, arrayOf<TrustManager>(trustManager), SecureRandom())

            return OkHttpClient.Builder()
                .sslSocketFactory(sslContext.socketFactory, trustManager)
                .connectTimeout(CONNECT_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .readTimeout(READ_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .callTimeout(CALL_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .retryOnConnectionFailure(true)
                .build()
        }

        private fun systemTrustManager(): X509TrustManager = trustManagerFor(null)

        private fun bundledSectigoR46TrustManager(context: Context): X509TrustManager {
            val certificateFactory = CertificateFactory.getInstance("X.509")
            val r46Root = context.resources.openRawResource(R.raw.sectigo_r46_root).use { input ->
                certificateFactory.generateCertificate(input) as X509Certificate
            }
            val localTrustStore = KeyStore.getInstance(KeyStore.getDefaultType()).apply {
                load(null, null)
                setCertificateEntry("sectigo-public-server-authentication-root-r46", r46Root)
            }
            return trustManagerFor(localTrustStore)
        }

        private fun trustManagerFor(keyStore: KeyStore?): X509TrustManager {
            val factory = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm())
            factory.init(keyStore)
            return factory.trustManagers.filterIsInstance<X509TrustManager>().singleOrNull()
                ?: throw IllegalStateException("No X509TrustManager is available")
        }
    }

    private class CompositeX509TrustManager(
        private vararg val delegates: X509TrustManager
    ) : X509TrustManager {
        override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {
            checkTrusted(chain, authType) { trustManager ->
                trustManager.checkClientTrusted(chain, authType)
            }
        }

        override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {
            checkTrusted(chain, authType) { trustManager ->
                trustManager.checkServerTrusted(chain, authType)
            }
        }

        override fun getAcceptedIssuers(): Array<X509Certificate> = delegates
            .flatMap { it.acceptedIssuers.asIterable() }
            .distinctBy { it.encoded.contentHashCode() }
            .toTypedArray()

        private fun checkTrusted(
            chain: Array<X509Certificate>,
            authType: String,
            checker: (X509TrustManager) -> Unit
        ) {
            var latestError: CertificateException? = null
            for (trustManager in delegates) {
                try {
                    checker(trustManager)
                    return
                } catch (error: CertificateException) {
                    latestError = error
                }
            }
            throw latestError ?: CertificateException("No configured trust manager accepted the certificate chain")
        }
    }
}
