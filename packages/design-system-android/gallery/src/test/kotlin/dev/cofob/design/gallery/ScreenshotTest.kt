package dev.cofob.design.gallery

import android.app.UiModeManager
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.captureRoboImage
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** One image of each page in each look. */
@RunWith(ParameterizedRobolectricTestRunner::class)
@Config(qualifiers = "w411dp-h3000dp-xhdpi-finger")
class ScreenshotTest(private val page: Page, private val look: Look) {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun page() {
        RuntimeEnvironment.setFontScale(look.fontScale)
        if (look.highContrast) {
            shadowOf(RuntimeEnvironment.getApplication().getSystemService(UiModeManager::class.java)).setContrast(1f)
        }
        rule.setContent {
            CofobTheme(look.style, look.colorMode, look.density) {
                Box(Modifier.testTag("page").background(CofobTheme.colors.canvas).padding(16.dp)) { PageContent(page) }
            }
        }
        rule.mainClock.advanceTimeBy(500)
        rule.onNodeWithTag("page").captureRoboImage("src/test/screenshots/${page.title}.$look.png")
    }

    class Look(
        private val name: String,
        val style: CfStyle,
        val colorMode: CfColorMode = CfColorMode.Light,
        val density: CfDensity = CfDensity.Comfortable,
        val fontScale: Float = 1f,
        val highContrast: Boolean = false,
    ) {
        override fun toString() = name
    }

    companion object {
        private val looks = listOf(
            Look("cofob.light", CfStyle.Cofob),
            Look("cofob.dark", CfStyle.Cofob, CfColorMode.Dark),
            Look("system.light", CfStyle.System),
            Look("system.dark", CfStyle.System, CfColorMode.Dark),
            Look("cofob.compact", CfStyle.Cofob, density = CfDensity.Compact),
            Look("cofob.dense", CfStyle.Cofob, density = CfDensity.Dense),
            Look("system.dense", CfStyle.System, density = CfDensity.Dense),
            Look("cofob.contrast", CfStyle.Cofob, highContrast = true),
            Look("cofob.text200", CfStyle.Cofob, fontScale = 2f),
            Look("system.text200", CfStyle.System, fontScale = 2f),
        )

        @JvmStatic
        @Parameters(name = "{0} {1}")
        fun parameters() = pages.flatMap { page -> looks.map { arrayOf(page, it) } }
    }
}
