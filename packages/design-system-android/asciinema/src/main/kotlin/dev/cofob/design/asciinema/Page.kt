package dev.cofob.design.asciinema

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.AssetManager
import android.graphics.Color
import android.net.Uri
import android.view.View
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebMessage
import android.webkit.WebMessagePort
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import dev.cofob.design.CfDensity
import java.util.Locale
import kotlin.time.Duration
import kotlin.time.DurationUnit
import org.json.JSONArray
import org.json.JSONObject

private const val HOST = "cofob-asciinema.invalid"
private const val ORIGIN = "https://$HOST"
private val PAGE_FILES = mapOf("index.html" to "text/html", "player.css" to "text/css", "player.js" to "text/javascript")

internal data class PageStyle(val dark: Boolean, val density: CfDensity) {
    fun toJson(): JSONObject = JSONObject()
        .put("theme", if (dark) "dark" else "light")
        .put("density", density.name.lowercase(Locale.ROOT))
}

/** The first message for the page. */
internal fun startMessage(label: String, options: CfAsciinemaOptions, style: PageStyle): JSONObject {
    fun seconds(duration: Duration) = duration.toDouble(DurationUnit.SECONDS)
    val json = JSONObject()
        .put("autoPlay", options.autoPlay)
        .put("loop", if (options.loop == Int.MAX_VALUE) true else options.loop)
        .put("startAt", seconds(options.startAt))
        .put("speed", options.speed.toDouble())
        // null removes the name.
        .put("idleTimeLimit", options.idleTimeLimit?.let(::seconds))
        .put("poster", options.poster)
        .put("controls", if (options.controls) "auto" else false)
        .put("markers", JSONArray(options.markers.map { JSONArray(listOf(seconds(it.time), it.label)) }))
        .put("pauseOnMarkers", options.pauseOnMarkers)
    return JSONObject().put("label", label).put("options", json).put("style", style.toJson())
}

/**
 * A web view that shows only the files of this module and the recording. The page and the application talk through a message
 * port that only the script of this module has.
 */
@SuppressLint("SetJavaScriptEnabled", "ViewConstructor")
internal class Page(
    context: Context,
    private val state: CfAsciinemaPlayerState,
    recording: String,
    start: JSONObject,
    onFullscreen: (Fullscreen?) -> Unit,
) : WebView(context) {
    private var port: WebMessagePort? = null
    private var style: PageStyle? = null

    init {
        settings.apply {
            javaScriptEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
            setGeolocationEnabled(false)
            // The recording always fills the width.
            textZoom = 100
        }
        setBackgroundColor(Color.TRANSPARENT)
        isVerticalScrollBarEnabled = false
        isHorizontalScrollBarEnabled = false
        overScrollMode = OVER_SCROLL_NEVER
        webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                pageResponse(context.assets, recording, request.url.toString())

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true

            override fun onPageFinished(view: WebView, url: String) {
                // An old web view cannot read the script of the page, so the page itself cannot report it.
                evaluateJavascript("CSS.supports('color', 'color-mix(in srgb, red, blue)')") { supported ->
                    if (supported != "true") state.fail() else if (port == null) connect(start)
                }
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                state.fail()
                return true
            }
        }
        webChromeClient = object : WebChromeClient() {
            override fun onShowCustomView(view: View, callback: CustomViewCallback) =
                onFullscreen(Fullscreen(view, callback::onCustomViewHidden))

            override fun onHideCustomView() = onFullscreen(null)
        }
        state.page = this
        loadUrl("$ORIGIN/index.html")
    }

    private fun connect(start: JSONObject) {
        val (own, other) = createWebMessageChannel()
        port = own
        own.setWebMessageCallback(
            object : WebMessagePort.WebMessageCallback() {
                override fun onMessage(port: WebMessagePort, message: WebMessage) = receive(JSONObject(message.data))
            },
        )
        postWebMessage(WebMessage(start.toString(), arrayOf(other)), Uri.Builder().scheme("https").authority(HOST).build())
    }

    private fun receive(message: JSONObject) {
        when (message.getString("event")) {
            "ready" -> {
                state.status = CfAsciinemaPlayerStatus.Ready
                style?.let { send("style", it.toJson()) }
            }
            "error" -> state.fail()
            "playing" -> state.playing = message.getBoolean("value")
            "height" -> state.height = message.getDouble("value").toFloat()
        }
    }

    fun send(command: String, value: Any? = null) {
        port?.postMessage(WebMessage(JSONObject().put("command", command).put("value", value).toString()))
    }

    fun setStyle(style: PageStyle) {
        if (this.style == style) return
        this.style = style
        send("style", style.toJson())
    }

    override fun destroy() {
        if (state.page === this) state.page = null
        port?.close()
        super.destroy()
    }
}

/** The files of the module and the recording. Everything else does not exist. */
internal fun pageResponse(assets: AssetManager, recording: String, url: String): WebResourceResponse {
    val name = url.removePrefix("$ORIGIN/")
    val type = PAGE_FILES[name]
    return when {
        type != null -> WebResourceResponse(type, "utf-8", assets.open("cofob-asciinema/$name"))
        name == "recording" -> WebResourceResponse("text/plain", "utf-8", recording.byteInputStream())
        else -> WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
    }
}
