package dev.cofob.design

import android.app.UiModeManager
import android.content.res.Configuration
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfMetrics

/** The look of the controls. */
@Immutable
public sealed class CfStyle {
    // A property and not a `when`, so that R8 can remove the renderers that an app does not use.
    internal abstract val renderers: CfRenderers

    /** Looks like the web components. */
    public data object Cofob : CfStyle() {
        override val renderers: CfRenderers get() = CofobRenderers
    }

    /** Material 3 controls with the colors and the font of cofob. */
    public data object System : CfStyle() {
        override val renderers: CfRenderers get() = SystemRenderers
    }
}

/** Light, dark, or the setting of the device. */
public enum class CfColorMode { Light, Dark, System }

/** Size of text, controls, and gaps. */
public enum class CfDensity { Comfortable, Compact, Dense }

/** The corners of controls and surfaces. */
public enum class CfCorners { Normal, Square, Round }

/** Size of a control. */
public enum class CfSize { Sm, Md, Lg }

/**
 * Sets the theme for [content]. Put it at the root of the app.
 *
 * A change of [style] resets the state of the controls.
 *
 * @param accent another color for buttons, links, and the focus. The default is the blue of cofob.
 * @param motion false removes the animations. They are also away if people remove them in the settings of the device.
 */
@Composable
public fun CofobTheme(
    style: CfStyle = CfStyle.Cofob,
    colorMode: CfColorMode = CfColorMode.System,
    density: CfDensity = CfDensity.Comfortable,
    accent: CfHue? = null,
    corners: CfCorners = CfCorners.Normal,
    motion: Boolean = true,
    content: @Composable () -> Unit,
) {
    val dark = when (colorMode) {
        CfColorMode.Light -> false
        CfColorMode.Dark -> true
        CfColorMode.System -> isSystemInDarkTheme()
    }
    val highContrast = isHighContrast()
    val base = when {
        highContrast && dark -> CfColors.HighContrastDark
        highContrast -> CfColors.HighContrastLight
        dark -> CfColors.Dark
        else -> CfColors.Light
    }
    // The high contrast is more important than the color.
    val colors = remember(base, accent, dark, highContrast) {
        if (accent == null || highContrast) base else base.withAccent(accent, dark)
    }
    CompositionLocalProvider(
        LocalCfStyle provides style,
        LocalCfColors provides colors,
        LocalCfDark provides dark,
        LocalCfCorners provides corners,
        LocalCfMotion provides remember(motion) { cfMotion(motion) },
    ) {
        CofobDensity(density, content)
    }
}

/** Another [density] for a part of the app, for example for a table with many rows. */
@Composable
public fun CofobDensity(density: CfDensity, content: @Composable () -> Unit) {
    val touch = LocalConfiguration.current.touchscreen != Configuration.TOUCHSCREEN_NOTOUCH
    val corners = LocalCfCorners.current
    val step = when (density) {
        CfDensity.Comfortable -> CfMetrics.Comfortable
        CfDensity.Compact -> CfMetrics.Compact
        CfDensity.Dense -> if (touch) CfMetrics.DenseTouch else CfMetrics.Dense
    }
    val metrics = remember(step, corners) { step.withCorners(corners) }
    CompositionLocalProvider(LocalCfDensity provides density, LocalCfMetrics provides metrics) {
        val colors = CofobTheme.colors
        CofobTheme.style.renderers.Theme {
            CompositionLocalProvider(
                LocalContentColor provides colors.text,
                LocalTextStyle provides cfTextStyle(metrics.fontMd.small),
                LocalTextSelectionColors provides TextSelectionColors(colors.accent, colors.accentSoftHover),
                LocalMinimumInteractiveComponentSize provides if (touch) 48.dp else metrics.targetSize,
                content = content,
            )
        }
    }
}

private fun CfMetrics.withCorners(corners: CfCorners): CfMetrics = when (corners) {
    CfCorners.Normal -> this
    CfCorners.Square -> copy(0.dp, 0.dp, 0.dp, 0.dp, 0.dp, 0.dp)
    CfCorners.Round -> copy(6.dp, 10.dp, 14.dp, 16.dp, 22.dp, 28.dp)
}

/** Values of the current theme. */
public object CofobTheme {
    public val style: CfStyle
        @Composable @ReadOnlyComposable
        get() = LocalCfStyle.current

    public val colors: CfColors
        @Composable @ReadOnlyComposable
        get() = LocalCfColors.current

    public val density: CfDensity
        @Composable @ReadOnlyComposable
        get() = LocalCfDensity.current

    /** Sizes of the current [density]. */
    public val metrics: CfMetrics
        @Composable @ReadOnlyComposable
        get() = LocalCfMetrics.current

    public val motion: CfMotion
        @Composable @ReadOnlyComposable
        get() = LocalCfMotion.current

    /** Whether the theme is dark. */
    public val isDark: Boolean
        @Composable @ReadOnlyComposable
        get() = LocalCfDark.current
}

private val LocalCfStyle = staticCompositionLocalOf<CfStyle> { CfStyle.Cofob }
private val LocalCfColors = staticCompositionLocalOf { CfColors.Light }
private val LocalCfDensity = staticCompositionLocalOf { CfDensity.Comfortable }
private val LocalCfMetrics = staticCompositionLocalOf { CfMetrics.Comfortable }
private val LocalCfCorners = staticCompositionLocalOf { CfCorners.Normal }
internal val LocalCfDark = staticCompositionLocalOf { false }

/** The contrast setting of Android 14 and newer. */
@Composable
private fun isHighContrast(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return false
    val context = LocalContext.current
    val manager = remember(context) { context.getSystemService(UiModeManager::class.java) }
    var contrast by remember(manager) { mutableFloatStateOf(manager.contrast) }
    DisposableEffect(manager) {
        val listener = UiModeManager.ContrastChangeListener { contrast = it }
        manager.addContrastChangeListener(context.mainExecutor, listener)
        onDispose { manager.removeContrastChangeListener(listener) }
    }
    return contrast >= 0.5f
}
