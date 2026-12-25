package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.graphics.Color

/** Meaning of a color. */
public enum class CfTone { Neutral, Accent, Info, Success, Warning, Danger }

@Composable
@ReadOnlyComposable
internal fun toneColor(tone: CfTone): Color {
    val colors = CofobTheme.colors
    return when (tone) {
        CfTone.Neutral -> colors.textStrong
        CfTone.Accent -> colors.accent
        CfTone.Info -> colors.info
        CfTone.Success -> colors.success
        CfTone.Warning -> colors.warning
        CfTone.Danger -> colors.danger
    }
}

/** Background for a text in [toneColor]. */
@Composable
@ReadOnlyComposable
internal fun toneSurface(tone: CfTone): Color {
    val colors = CofobTheme.colors
    return when (tone) {
        CfTone.Neutral -> colors.surfaceMuted
        CfTone.Accent -> colors.accentSoft
        CfTone.Info -> colors.infoSurface
        CfTone.Success -> colors.successSurface
        CfTone.Warning -> colors.warningSurface
        CfTone.Danger -> colors.dangerSurface
    }
}

@Composable
@ReadOnlyComposable
internal fun toneBorder(tone: CfTone): Color {
    val colors = CofobTheme.colors
    return when (tone) {
        CfTone.Neutral -> colors.border
        CfTone.Accent -> colors.accent
        CfTone.Info -> colors.infoBorder
        CfTone.Success -> colors.successBorder
        CfTone.Warning -> colors.warningBorder
        CfTone.Danger -> colors.dangerBorder
    }
}
