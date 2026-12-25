package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.cofob.design.tokens.CfConstants

public enum class CfBadgeVariant { Soft, Solid, Outline }

/** Short state or type of an item. For a value that people can remove, use [CfTag]. */
@Composable
public fun CfBadge(
    text: String,
    modifier: Modifier = Modifier,
    tone: CfTone = CfTone.Neutral,
    variant: CfBadgeVariant = CfBadgeVariant.Soft,
    size: CfSize = CfSize.Md,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val color = if (tone == CfTone.Neutral && variant != CfBadgeVariant.Solid) colors.textMuted else toneColor(tone)
    val padding = when (size) {
        CfSize.Sm -> PaddingValues(metrics.space1_5, metrics.space0_5)
        CfSize.Md -> PaddingValues(metrics.space2, metrics.space1)
        CfSize.Lg -> PaddingValues(metrics.space3, metrics.space1_5)
    }
    val look = when (variant) {
        CfBadgeVariant.Soft -> Modifier.background(toneSurface(tone), CircleShape)
        CfBadgeVariant.Solid -> Modifier.background(color, CircleShape)
        CfBadgeVariant.Outline -> Modifier.border(1.dp, color, CircleShape)
    }
    Text(
        text,
        modifier
            .then(look)
            .heightIn(min = metrics.space6)
            .wrapContentHeight()
            .padding(padding),
        color = when {
            variant != CfBadgeVariant.Solid -> color
            tone == CfTone.Accent -> colors.accentContrast
            else -> colors.canvas
        },
        style = badgeTextStyle(size),
    )
}

@Composable
@ReadOnlyComposable
internal fun badgeTextStyle(size: CfSize): TextStyle {
    val metrics = CofobTheme.metrics
    val fontSize = when (size) {
        CfSize.Sm -> 11.sp
        CfSize.Md -> metrics.fontXs.small
        CfSize.Lg -> metrics.fontSm.small
    }
    return cfTextStyle(fontSize, CfConstants.fontWeightSemibold, lineHeight = 1.25f)
}
