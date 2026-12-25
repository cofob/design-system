package dev.cofob.design.stickers

import android.animation.ValueAnimator
import android.graphics.ImageDecoder
import android.graphics.drawable.AnimatedImageDrawable
import android.graphics.drawable.Drawable
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.asAndroidColorFilter
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.painter.Painter
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.currentStateAsState
import com.airbnb.lottie.LottieComposition
import com.airbnb.lottie.LottieCompositionFactory
import com.airbnb.lottie.compose.LottieConstants
import com.airbnb.lottie.compose.animateLottieCompositionAsState
import com.airbnb.lottie.compose.rememberLottiePainter
import java.io.IOException
import java.nio.ByteBuffer
import java.util.zip.GZIPInputStream
import kotlin.math.roundToInt
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val MAX_VECTOR = 16 * 1024 * 1024

/** Loads a picture from [src], for `CfSticker` and `CfInlineEmoji`. Returns null until the picture is there, and after an error. */
@Composable
public fun rememberCfStickerPainter(src: String): Painter? = when (val image = rememberImage(src)) {
    null -> null
    else -> image.painter(playing = false)
}

/** The first frame, the animation, or null. */
@Composable
internal fun stickerPainter(sticker: CfAnimatedStickerModel, playback: CfStickerPlayback): Painter? {
    val lifecycle by LocalLifecycleOwner.current.lifecycle.currentStateAsState()
    // Read again when the user comes back from the settings.
    val animations = remember(lifecycle) { ValueAnimator.areAnimatorsEnabled() }
    val play = playback == CfStickerPlayback.Auto && CfAnimatedStickers.enabled && animations
    val firstFrame = sticker.firstFrameSrc?.let { rememberCfStickerPainter(it) }
    if (!play && sticker.firstFrameSrc != null) return firstFrame
    return rememberImage(sticker.src)?.painter(play && lifecycle.isAtLeast(Lifecycle.State.STARTED)) ?: firstFrame
}

@Composable
private fun rememberImage(src: String): StickerImage? {
    val loader = stickerLoader()
    val image by produceState<StickerImage?>(null, src, loader) {
        value = null
        value = try {
            val bytes = loader.load(src)
            withContext(Dispatchers.Default) { decode(bytes, src) }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.w("CofobStickers", "No sticker from $src: $e")
            null
        }
    }
    return image
}

private sealed interface StickerImage {
    @Composable
    fun painter(playing: Boolean): Painter
}

private class VectorSticker(private val composition: LottieComposition) : StickerImage {
    @Composable
    override fun painter(playing: Boolean): Painter {
        val progress by animateLottieCompositionAsState(composition, isPlaying = playing, iterations = LottieConstants.IterateForever)
        return rememberLottiePainter(composition, progress)
    }
}

private class BitmapSticker(private val drawable: Drawable) : StickerImage {
    @Composable
    override fun painter(playing: Boolean): Painter {
        val painter = remember { DrawablePainter(drawable) }
        if (playing && drawable is AnimatedImageDrawable) {
            DisposableEffect(drawable) {
                drawable.start()
                onDispose { drawable.stop() }
            }
        }
        return painter
    }
}

/** A TGS file is a Lottie animation in a gzip file. */
private fun decode(bytes: ByteArray, src: String): StickerImage {
    if (bytes.size > 2 && bytes[0] == 0x1f.toByte() && bytes[1] == 0x8b.toByte()) {
        val json = GZIPInputStream(bytes.inputStream()).use { it.readLimited(MAX_VECTOR) }
        val result = LottieCompositionFactory.fromJsonInputStreamSync(json.inputStream(), src)
        return VectorSticker(result.value ?: throw IOException(result.exception))
    }
    return BitmapSticker(ImageDecoder.decodeDrawable(ImageDecoder.createSource(ByteBuffer.wrap(bytes))))
}

/** Draws again when an animated picture shows its next frame. */
private class DrawablePainter(private val drawable: Drawable) : Painter(), Drawable.Callback {
    private val handler = Handler(Looper.getMainLooper())
    private var frame by mutableIntStateOf(0)

    init {
        drawable.callback = this
    }

    override val intrinsicSize = Size(drawable.intrinsicWidth.toFloat(), drawable.intrinsicHeight.toFloat())

    override fun DrawScope.onDraw() {
        val _ = frame
        drawable.setBounds(0, 0, size.width.roundToInt(), size.height.roundToInt())
        drawIntoCanvas { drawable.draw(it.nativeCanvas) }
    }

    override fun applyAlpha(alpha: Float): Boolean {
        drawable.alpha = (alpha * 255).roundToInt()
        return true
    }

    override fun applyColorFilter(colorFilter: ColorFilter?): Boolean {
        drawable.colorFilter = colorFilter?.asAndroidColorFilter()
        return true
    }

    override fun invalidateDrawable(who: Drawable) {
        frame++
    }

    override fun scheduleDrawable(who: Drawable, what: Runnable, time: Long) {
        val _ = handler.postAtTime(what, time)
    }

    override fun unscheduleDrawable(who: Drawable, what: Runnable) = handler.removeCallbacks(what)
}
