package dev.cofob.design

import android.app.UiModeManager
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfMetrics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
class CofobThemeTest {
    @get:Rule
    val rule = createComposeRule()

    private lateinit var colors: CfColors
    private lateinit var metrics: CfMetrics

    private fun theme(colorMode: CfColorMode = CfColorMode.System, density: CfDensity = CfDensity.Comfortable) {
        rule.setContent {
            CofobTheme(colorMode = colorMode, density = density) {
                colors = CofobTheme.colors
                metrics = CofobTheme.metrics
            }
        }
        rule.waitForIdle()
    }

    @Test
    fun light() {
        theme()
        assertSame(CfColors.Light, colors)
        assertSame(CfMetrics.Comfortable, metrics)
    }

    @Test
    @Config(qualifiers = "+night")
    fun systemDark() {
        theme()
        assertSame(CfColors.Dark, colors)
    }

    @Test
    @Config(qualifiers = "+night")
    fun lightOnADarkDevice() {
        theme(CfColorMode.Light)
        assertSame(CfColors.Light, colors)
    }

    @Test
    fun tokensWithNames() {
        assertEquals(CfColors.Dark.accent, CfColors.Dark.toMap()["accent"])
        val metrics = CfMetrics.Compact
        assertSame(metrics.font2xl, metrics.fontSizes()["font2xl"])
        assertEquals(metrics.lineHeightTight, metrics.factors()["lineHeightTight"])
        assertEquals(metrics.space0_5, metrics.lengths()["space0_5"])
    }

    @Test
    fun highContrast() {
        shadowOf(RuntimeEnvironment.getApplication().getSystemService(UiModeManager::class.java)).setContrast(1f)
        theme(CfColorMode.Dark)
        assertSame(CfColors.HighContrastDark, colors)
    }

    @Test
    fun denseHasTheHeightsOfCompactOnTouch() {
        theme(density = CfDensity.Dense)
        assertEquals(CfMetrics.Compact.controlHeightMd, metrics.controlHeightMd)
        assertEquals(CfMetrics.Dense.space4, metrics.space4)
    }

    @Test
    @Config(qualifiers = "+notouch")
    fun denseWithoutTouch() {
        theme(density = CfDensity.Dense)
        assertEquals(24.dp, metrics.controlHeightMd)
    }
}
