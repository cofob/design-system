package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.colorspace.ColorSpaces
import androidx.compose.ui.graphics.lerp
import dev.cofob.design.tokens.CfColors
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** A color that people choose, for example for a label or a board. It has no meaning, unlike [CfTone]. */
public enum class CfHue(internal val degrees: Float, internal val chroma: Float) {
    Gray(260f, 0.015f),
    Red(25f, 0.17f),
    Orange(50f, 0.14f),
    Yellow(90f, 0.12f),
    Green(148f, 0.14f),
    Teal(190f, 0.1f),
    Blue(240f, 0.13f),
    Purple(295f, 0.17f),
    Pink(350f, 0.17f),
    ;

    /** This hue with another lightness. [turn] is an angle in degrees to a color near it. */
    public fun color(lightness: Float, turn: Float = 0f, saturation: Float = 1f): Color {
        val angle = (degrees + turn) * PI.toFloat() / 180
        val chroma = chroma * saturation
        return Color(lightness, chroma * cos(angle), chroma * sin(angle), 1f, ColorSpaces.Oklab).convert(ColorSpaces.Srgb)
    }
}

/**
 * The colors of a [CfHue] in the current theme.
 *
 * @property solid for a mark or a line.
 * @property soft background of a label.
 * @property onSoft text on [soft].
 */
@Immutable
public class CfHueColors internal constructor(public val solid: Color, public val soft: Color, public val onSoft: Color)

/** The colors of [hue] in the current theme. */
@Composable
public fun cfHueColors(hue: CfHue): CfHueColors {
    val colors = CofobTheme.colors
    val dark = LocalCfDark.current
    return remember(hue, colors, dark) {
        val solid = hue.color(if (dark) 0.78f else 0.52f)
        CfHueColors(solid, lerp(colors.surfaceRaised, solid, 0.16f), lerp(colors.textStrong, solid, 0.8f))
    }
}

/** The theme with another accent. The contrast stays, because all hues have the same lightness. */
internal fun CfColors.withAccent(hue: CfHue, dark: Boolean): CfColors = if (dark) {
    copy(
        accent = hue.color(0.78f),
        accentHover = hue.color(0.85f, saturation = 0.8f),
        accentActive = hue.color(0.9f, saturation = 0.6f),
        accentSoft = hue.color(0.29f, saturation = 0.45f),
        accentSoftHover = hue.color(0.36f, saturation = 0.5f),
        accentContrast = hue.color(0.2f, saturation = 0.4f),
        accentSolid = hue.color(0.48f),
        accentSolidHover = hue.color(0.4f),
        accentSolidContrast = Color.White,
        focus = hue.color(0.78f),
        marker = hue.color(0.48f),
    )
} else {
    copy(
        accent = hue.color(0.48f),
        accentHover = hue.color(0.4f),
        accentActive = hue.color(0.3f),
        accentSoft = hue.color(0.95f, saturation = 0.25f),
        accentSoftHover = hue.color(0.9f, saturation = 0.4f),
        accentContrast = Color.White,
        accentSolid = hue.color(0.48f),
        accentSolidHover = hue.color(0.4f),
        accentSolidContrast = Color.White,
        focus = hue.color(0.58f),
        marker = hue.color(0.84f, saturation = 0.7f),
    )
}
