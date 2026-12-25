package dev.cofob.design.gallery

import android.app.UiModeManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.scale
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.core.graphics.PathParser
import androidx.core.graphics.createBitmap
import com.github.takahirom.roborazzi.captureRoboImage
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.pages.BlueLinePage
import dev.cofob.design.gallery.pages.ButtonGroupPage
import dev.cofob.design.gallery.pages.ButtonPage
import dev.cofob.design.gallery.pages.CheckboxPage
import dev.cofob.design.gallery.pages.ColorFieldPage
import dev.cofob.design.gallery.pages.CommandPalettePage
import dev.cofob.design.gallery.pages.ConfirmDialogPage
import dev.cofob.design.gallery.pages.DialogPage
import dev.cofob.design.gallery.pages.DrawerPage
import dev.cofob.design.gallery.pages.DropdownMenuPage
import dev.cofob.design.gallery.pages.FieldLayoutPage
import dev.cofob.design.gallery.pages.FieldRowPage
import dev.cofob.design.gallery.pages.FileUploadPage
import dev.cofob.design.gallery.pages.FormPage
import dev.cofob.design.gallery.pages.HighlightPage
import dev.cofob.design.gallery.pages.ListboxPage
import dev.cofob.design.gallery.pages.NumberFieldPage
import dev.cofob.design.gallery.pages.PopoverPage
import dev.cofob.design.gallery.pages.RichTextEditorPage
import dev.cofob.design.gallery.pages.SegmentedControlPage
import dev.cofob.design.gallery.pages.SliderPage
import dev.cofob.design.gallery.pages.SwitchPage
import dev.cofob.design.gallery.pages.TagsInputPage
import dev.cofob.design.gallery.pages.TextFieldPage
import dev.cofob.design.gallery.pages.ToastPage
import dev.cofob.design.gallery.pages.TooltipPage
import dev.cofob.design.stickers.CfStickerLoader
import dev.cofob.design.stickers.LocalCfStickerLoader
import java.io.ByteArrayOutputStream
import org.junit.Rule
import org.junit.Test
import org.junit.rules.ExternalResource
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** Draws each page in each look. The looks in [Look.isStored] are compared with the stored images. */
@RunWith(ParameterizedRobolectricTestRunner::class)
@Config(qualifiers = "w411dp-h6000dp-xhdpi-finger")
class ScreenshotTest(private val page: Page, private val look: Look) {
    /** Changes the window before the compose rule opens it. Other pages keep their window, because it changes the round corners. */
    @get:Rule(order = 0)
    val window = object : ExternalResource() {
        override fun before() {
            if (page == RichTextEditorPage) RuntimeEnvironment.setQualifiers("+h9000dp")
        }
    }

    @get:Rule(order = 1)
    val rule = createComposeRule()

    /** The tests do not use the network. */
    private val stickers = CfStickerLoader { url -> stickerPicture(if ("2764" in url) heartPath else mousePath) }

    @Test
    fun page() {
        RuntimeEnvironment.setFontScale(look.fontScale)
        if (look.highContrast) {
            shadowOf(RuntimeEnvironment.getApplication().getSystemService(UiModeManager::class.java)).setContrast(1f)
        }
        rule.setContent {
            CofobTheme(look.style, look.colorMode, look.density) {
                val direction = if (look.rightToLeft) LayoutDirection.Rtl else LayoutDirection.Ltr
                CompositionLocalProvider(LocalLayoutDirection provides direction, LocalCfStickerLoader provides stickers) {
                    Box(Modifier.testTag("page").background(CofobTheme.colors.canvas).padding(16.dp)) { PageContent(page) }
                }
            }
        }
        rule.mainClock.advanceTimeBy(900)
        if (page.loadsImages) {
            Thread.sleep(500)
            rule.waitForIdle()
        }
        val content = rule.onNodeWithTag("page").assertIsDisplayed()
        if (look.isStored(page)) {
            content.captureRoboImage("src/test/screenshots/${page.title}.$look.webp", pictureOptions)
        }
    }

    class Look(
        private val name: String,
        val style: CfStyle,
        val colorMode: CfColorMode = CfColorMode.Light,
        val density: CfDensity = CfDensity.Comfortable,
        val fontScale: Float = 1f,
        val highContrast: Boolean = false,
        val rightToLeft: Boolean = false,
        private val storedPages: List<Page>? = null,
    ) {
        fun isStored(page: Page) = when {
            storedPages != null -> page in storedPages
            else -> name == "cofob.light" || page !in closedPages
        }

        override fun toString() = name
    }

    companion object {
        /** The pages with own colors in the system style. */
        private val ownColors = listOf(
            HighlightPage, ButtonPage, FormPage, ColorFieldPage, FileUploadPage, ListboxPage, BlueLinePage,
        )

        /** The pages that show how the density changes the parts of a control, and not only its height. */
        private val densePages = listOf(ButtonPage, TextFieldPage, TagsInputPage, CheckboxPage, ListboxPage)

        /** The pages where the content of a line does not fit with large text. */
        private val largeTextPages = listOf(FieldRowPage, FieldLayoutPage, FileUploadPage, SegmentedControlPage)

        /** The pages with parts that have a left and a right side. */
        private val directionPages = listOf(
            ButtonGroupPage, TextFieldPage, NumberFieldPage, SliderPage, ColorFieldPage, SwitchPage, SegmentedControlPage,
        )

        /** The pages with buttons only. SurfaceTest stores what they open. */
        private val closedPages = listOf(
            DialogPage, ConfirmDialogPage, DrawerPage, PopoverPage, DropdownMenuPage, CommandPalettePage, ToastPage, TooltipPage,
        )

        private val looks = listOf(
            Look("cofob.light", CfStyle.Cofob),
            Look("cofob.dark", CfStyle.Cofob, CfColorMode.Dark),
            Look("system.light", CfStyle.System),
            Look("system.dark", CfStyle.System, CfColorMode.Dark, storedPages = ownColors),
        )

        /** For the controls: other sizes, large text, and right to left. */
        private val controlLooks = looks + listOf(
            Look("cofob.compact", CfStyle.Cofob, density = CfDensity.Compact, storedPages = emptyList()),
            Look("cofob.dense", CfStyle.Cofob, density = CfDensity.Dense, storedPages = densePages),
            Look("system.dense", CfStyle.System, density = CfDensity.Dense, storedPages = emptyList()),
            Look("cofob.text200", CfStyle.Cofob, fontScale = 2f, storedPages = largeTextPages),
            Look("cofob.rtl", CfStyle.Cofob, rightToLeft = true, storedPages = directionPages),
        )

        private val contrast = Look("cofob.contrast", CfStyle.Cofob, highContrast = true)

        @JvmStatic
        @Parameters(name = "{0} {1}")
        fun parameters() = pages.flatMap { page -> (if (page.control) controlLooks else looks).map { arrayOf(page, it) } } +
            listOf(arrayOf(ButtonPage, contrast), arrayOf(TextFieldPage, contrast))
    }
}

private const val mousePath = "M.5 2a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M4.5 2a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M1 8V5l3-3 3 3v3z"
private const val heartPath = "M4 7.5 1 4.5A2 2 0 0 1 4 1.8 2 2 0 0 1 7 4.5z"

/** Draws a sticker, because its file is not in the repository. */
private fun stickerPicture(path: String): ByteArray {
    val bitmap = createBitmap(192, 192)
    val canvas = Canvas(bitmap).apply { scale(24f, 24f) }
    canvas.drawPath(PathParser.createPathFromPathData(path), Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(225, 29, 72) })
    return ByteArrayOutputStream().also { check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }.toByteArray()
}
