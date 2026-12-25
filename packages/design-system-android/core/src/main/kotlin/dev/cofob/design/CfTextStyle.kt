package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.em
import dev.cofob.design.tokens.CfConstants

internal val Manrope = FontFamily(
    listOf(
        CfConstants.fontWeightNormal,
        CfConstants.fontWeightMedium,
        CfConstants.fontWeightSemibold,
        CfConstants.fontWeightBold,
    ).map { weight ->
        Font(
            R.font.manrope,
            weight,
            variationSettings = FontVariation.Settings(FontVariation.weight(weight.weight)),
        )
    },
)

/** Manrope with a line height that follows the font size, as in CSS. */
@Composable
@ReadOnlyComposable
internal fun cfTextStyle(
    size: TextUnit,
    weight: FontWeight = CfConstants.fontWeightNormal,
    lineHeight: Float = CofobTheme.metrics.lineHeightNormal,
): TextStyle = TextStyle(
    fontFamily = Manrope,
    fontSize = size,
    fontWeight = weight,
    lineHeight = lineHeight.em,
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
)

/** Font size of a control. */
@Composable
@ReadOnlyComposable
internal fun controlFontSize(size: CfSize): TextUnit = when (size) {
    CfSize.Sm -> CofobTheme.metrics.fontSm.small
    CfSize.Md -> CofobTheme.metrics.fontMd.small
    CfSize.Lg -> CofobTheme.metrics.fontLg.small
}
