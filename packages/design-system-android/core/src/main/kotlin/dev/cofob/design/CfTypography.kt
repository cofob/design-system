package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.lerp
import dev.cofob.design.tokens.CfConstants
import dev.cofob.design.tokens.CfFontSize

/**
 * Text styles of the current theme, for the `Text` of Material.
 *
 * The large sizes grow with the width of the window. For a heading, use [CfHeading].
 */
public object CfTypography {
    public val textXs: TextStyle
        @Composable @ReadOnlyComposable
        get() = cfTextStyle(CofobTheme.metrics.fontXs.fluid)

    public val textSm: TextStyle
        @Composable @ReadOnlyComposable
        get() = cfTextStyle(CofobTheme.metrics.fontSm.fluid)

    public val textMd: TextStyle
        @Composable @ReadOnlyComposable
        get() = cfTextStyle(CofobTheme.metrics.fontMd.fluid)

    public val textLg: TextStyle
        @Composable @ReadOnlyComposable
        get() = cfTextStyle(CofobTheme.metrics.fontLg.fluid)

    public val textXl: TextStyle
        @Composable @ReadOnlyComposable
        get() = cfTextStyle(CofobTheme.metrics.fontXl.fluid)

    /** Code in a sentence. For code with a copy action, use [CfCode]. */
    public val code: SpanStyle
        @Composable @ReadOnlyComposable
        get() = SpanStyle(
            fontFamily = FontFamily.Monospace,
            fontSize = 0.9.em,
            background = CofobTheme.colors.surfaceMuted,
        )
}

/** The size for the width of the window, as `clamp()` in tokens.css. */
internal val CfFontSize.fluid: TextUnit
    @Composable @ReadOnlyComposable
    get() {
        val width = LocalWindowInfo.current.containerDpSize.width.value
        return lerp(small, large, ((width - NARROW) / (WIDE - NARROW)).coerceIn(0f, 1f))
    }

private const val NARROW = 320f
private const val WIDE = 1200f

@Composable
@ReadOnlyComposable
internal fun headingStyle(level: Int, size: CfHeadingSize?): TextStyle {
    val metrics = CofobTheme.metrics
    val fontSize = when (size) {
        CfHeadingSize.Sm -> metrics.fontLg
        CfHeadingSize.Md -> metrics.fontXl
        CfHeadingSize.Lg -> metrics.font2xl
        CfHeadingSize.Xl -> metrics.font3xl
        CfHeadingSize.Xxl -> metrics.font4xl
        null -> when (level) {
            1 -> metrics.font5xl
            2 -> metrics.font4xl
            3 -> metrics.font3xl
            4 -> metrics.font2xl
            5 -> metrics.fontXl
            else -> metrics.fontLg
        }
    }
    return cfTextStyle(
        fontSize.fluid,
        if (level == 1) CfConstants.fontWeightSemibold else CfConstants.fontWeightMedium,
        metrics.lineHeightTight,
    ).copy(color = CofobTheme.colors.textStrong, letterSpacing = CfConstants.letterSpacingTight)
}
