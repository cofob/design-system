package dev.cofob.design.stickers

import android.animation.ValueAnimator
import android.graphics.Bitmap
import android.graphics.Color
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color as ComposeColor
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.height
import androidx.compose.ui.unit.width
import androidx.core.graphics.createBitmap
import dev.cofob.design.CfStyle
import dev.cofob.design.StyleTest
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.zip.GZIPOutputStream
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import org.robolectric.util.ReflectionHelpers

private const val TGS = "https://example.com/a.tgs"
private const val FIRST_FRAME = "https://example.com/a.webp"

class CfAnimatedStickerTest(style: CfStyle) : StyleTest(style) {
    private val loaded = mutableListOf<String>()
    private val loader = CfStickerLoader { url ->
        loaded += url
        when (url) {
            TGS -> redSquareTgs()
            FIRST_FRAME -> picture(Color.GREEN)
            else -> throw IOException()
        }
    }

    @After
    fun reset() {
        CfAnimatedStickers.enabled = true
        setAnimatorScale(1f)
    }

    private fun setStickers(content: @Composable () -> Unit) {
        // The decoding is in other threads.
        setContent { CompositionLocalProvider(LocalCfStickerLoader provides loader) { content() } }
    }

    private fun centerIs(color: Int) {
        rule.waitUntil(5000) {
            val image = rule.onNodeWithContentDescription("A mouse").captureToImage().asAndroidBitmap()
            image.getPixel(image.width / 2, image.height / 2) == color
        }
    }

    @Test
    fun playsTheAnimation() {
        setStickers { CfAnimatedSticker(CfAnimatedStickerModel(TGS, FIRST_FRAME), "A mouse") }
        centerIs(Color.RED)
    }

    @Test
    fun theSettingShowsTheFirstFrame() {
        setStickers {
            CfAnimatedSticker(CfAnimatedStickerModel(TGS, FIRST_FRAME), "A mouse")
            CfAnimatedStickerToggle()
        }
        centerIs(Color.RED)
        rule.onNodeWithText("Animated stickers").performClick()
        assertFalse(CfAnimatedStickers.enabled)
        centerIs(Color.GREEN)
    }

    @Test
    fun staticLoadsOnlyTheFirstFrame() {
        setStickers { CfAnimatedSticker(CfAnimatedStickerModel(TGS, FIRST_FRAME), "A mouse", playback = CfStickerPlayback.Static) }
        centerIs(Color.GREEN)
        assertEquals(listOf(FIRST_FRAME), loaded)
    }

    @Test
    fun removedAnimationsShowTheFirstFrame() {
        setAnimatorScale(0f)
        setStickers { CfAnimatedSticker(CfAnimatedStickerModel(TGS, FIRST_FRAME), "A mouse") }
        centerIs(Color.GREEN)
        assertEquals(listOf(FIRST_FRAME), loaded)
    }

    @Test
    fun anErrorKeepsThePlaceholder() {
        setStickers {
            CfAnimatedSticker(CfAnimatedStickerModel("https://example.com/none"), "A mouse", placeholder = ColorPainter(ComposeColor.Blue))
        }
        centerIs(Color.BLUE)
    }
}

/** The setting "Remove animations" of the device. */
private fun setAnimatorScale(scale: Float) {
    ReflectionHelpers.callStaticMethod<Unit>(
        ValueAnimator::class.java,
        "setDurationScale",
        ReflectionHelpers.ClassParameter.from(Float::class.javaPrimitiveType, scale),
    )
}

private fun picture(color: Int): ByteArray {
    val bitmap = createBitmap(8, 8).apply { eraseColor(color) }
    return ByteArrayOutputStream().also { check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }.toByteArray()
}

/** An animation of one second with a red square. */
private fun redSquareTgs(): ByteArray {
    val json = """
        {"v":"5.5.2","fr":60,"ip":0,"op":60,"w":512,"h":512,"layers":[{"ty":4,"ip":0,"op":60,"st":0,"ks":{},"shapes":[
        {"ty":"rc","p":{"a":0,"k":[256,256]},"s":{"a":0,"k":[512,512]},"r":{"a":0,"k":0}},
        {"ty":"fl","c":{"a":0,"k":[1,0,0,1]},"o":{"a":0,"k":100}}]}]}
    """.trimIndent()
    return ByteArrayOutputStream().also { out -> GZIPOutputStream(out).use { it.write(json.encodeToByteArray()) } }.toByteArray()
}
