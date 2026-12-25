package dev.cofob.design

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfMetrics

// The Material theme for the controls of the system style and for the bars, menus, and dialogs of both styles.

@Composable
internal fun materialColors(): ColorScheme {
    val colors = CofobTheme.colors
    val dark = LocalCfDark.current
    return remember(colors, dark) { colors.toMaterial(if (dark) darkColorScheme() else lightColorScheme()) }
}

private fun CfColors.toMaterial(base: ColorScheme): ColorScheme = base.copy(
    primary = accent,
    onPrimary = accentContrast,
    primaryContainer = accentSoft,
    onPrimaryContainer = textStrong,
    inversePrimary = marker,
    secondary = textMuted,
    onSecondary = canvas,
    secondaryContainer = accentSoft,
    onSecondaryContainer = textStrong,
    tertiary = accent,
    onTertiary = accentContrast,
    tertiaryContainer = accentSoft,
    onTertiaryContainer = textStrong,
    background = canvas,
    onBackground = text,
    surface = canvas,
    onSurface = text,
    surfaceVariant = surfaceMuted,
    onSurfaceVariant = textMuted,
    // No color change with the elevation.
    surfaceTint = canvas,
    inverseSurface = surfaceInverse,
    inverseOnSurface = textInverse,
    error = danger,
    onError = canvas,
    errorContainer = dangerSurface,
    onErrorContainer = danger,
    outline = borderStrong,
    outlineVariant = border,
    scrim = overlay.copy(alpha = 1f),
    surfaceBright = surfaceRaised,
    surfaceDim = surfaceMuted,
    surfaceContainerLowest = canvas,
    surfaceContainerLow = surface,
    surfaceContainer = surface,
    surfaceContainerHigh = surfaceMuted,
    surfaceContainerHighest = surfaceMuted,
)

@Composable
internal fun materialTypography(): Typography {
    val metrics = CofobTheme.metrics
    return remember(metrics) { metrics.toMaterial() }
}

/** In the comfortable density these are the sizes of Material. */
private fun CfMetrics.toMaterial(): Typography {
    val base = Typography(fontFamily = Manrope)
    return Typography(
        fontFamily = Manrope,
        titleMedium = base.titleMedium.copy(fontSize = fontMd.small),
        titleSmall = base.titleSmall.copy(fontSize = fontSm.small),
        bodyLarge = base.bodyLarge.copy(fontSize = fontMd.small),
        bodyMedium = base.bodyMedium.copy(fontSize = fontSm.small),
        bodySmall = base.bodySmall.copy(fontSize = fontXs.small),
        labelLarge = base.labelLarge.copy(fontSize = fontSm.small),
        labelMedium = base.labelMedium.copy(fontSize = fontXs.small),
    )
}

@Composable
internal fun cofobShapes(): Shapes {
    val metrics = CofobTheme.metrics
    return remember(metrics) {
        Shapes(
            extraSmall = RoundedCornerShape(metrics.radiusSm),
            small = RoundedCornerShape(metrics.radiusMd),
            medium = RoundedCornerShape(metrics.radiusLg),
            large = RoundedCornerShape(metrics.radiusXl),
            extraLarge = RoundedCornerShape(metrics.radius2xl),
        )
    }
}
