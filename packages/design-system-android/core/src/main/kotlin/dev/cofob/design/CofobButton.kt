package dev.cofob.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.FirstBaseline
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.cofob.design.tokens.CfConstants

@Composable
internal fun CofobButton(props: ButtonProps, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val active = props.enabled && !props.loading
    val colors = buttonColors(props.variant, highlighted = active && (hovered || pressed))
    val container by animateColorAsState(
        colors.container,
        tween(CfConstants.durationFast, easing = CfConstants.easeStandard),
        label = "container",
    )
    val shape = RoundedCornerShape(metrics.radiusMd)
    val (minHeight, horizontal, vertical) = when (props.size) {
        CfSize.Sm -> Triple(metrics.controlHeightSm, metrics.space3, metrics.space1)
        CfSize.Md -> Triple(metrics.controlHeightMd, metrics.space4, metrics.space2)
        CfSize.Lg -> Triple(metrics.controlHeightLg, metrics.space5, metrics.space3)
    }
    Row(
        modifier = modifier
            .minimumInteractiveComponentSize()
            .focusRing(interactionSource, metrics.radiusMd)
            .alpha(if (active) 1f else 0.55f)
            .background(container, shape)
            .border(1.dp, colors.border, shape)
            .drawBehind {
                if (!pressed || !active) return@drawBehind
                val line = 1.dp.toPx()
                drawRoundRect(
                    color = colors.content.copy(alpha = 0.28f),
                    topLeft = Offset(line * 1.5f, line * 1.5f),
                    size = Size(this.size.width - 3 * line, this.size.height - 3 * line),
                    cornerRadius = CornerRadius(metrics.radiusMd.toPx() - line * 1.5f),
                    style = Stroke(line),
                )
            }
            .clickable(
                interactionSource = interactionSource,
                indication = null,
                enabled = props.enabled,
                role = Role.Button,
                onClick = props.onClick,
            )
            .defaultMinSize(minHeight = minHeight)
            .padding(horizontal = horizontal + 1.dp, vertical = vertical),
        horizontalArrangement = Arrangement.spacedBy(metrics.space2, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(
            LocalContentColor provides colors.content,
            LocalTextStyle provides
                cfTextStyle(controlFontSize(props.size), CfConstants.fontWeightSemibold, lineHeight = 1f)
                    .copy(textAlign = TextAlign.Center),
        ) {
            if (props.loading) Spinner()
            props.leading?.let { IconSlot(content = it) }
            props.content(this)
            props.trailing?.let { IconSlot(content = it) }
        }
    }
}

private class ButtonColors(val container: Color, val border: Color, val content: Color)

@Composable
private fun buttonColors(variant: CfButtonVariant, highlighted: Boolean): ButtonColors {
    val colors = CofobTheme.colors
    return when (variant) {
        CfButtonVariant.Primary -> ButtonColors(
            container = if (highlighted) colors.accentHover else colors.accent,
            border = Color.Transparent,
            content = colors.accentContrast,
        )

        CfButtonVariant.Secondary -> ButtonColors(
            container = if (highlighted) colors.surfaceMuted else colors.surfaceRaised,
            border = colors.border,
            content = colors.textStrong,
        )

        CfButtonVariant.Ghost -> ButtonColors(
            container = if (highlighted) colors.accentSoft else colors.accentSoft.copy(alpha = 0f),
            border = Color.Transparent,
            content = colors.accent,
        )

        CfButtonVariant.Danger -> ButtonColors(
            container = if (highlighted) colors.dangerSolidHover else colors.dangerSolid,
            border = Color.Transparent,
            content = colors.dangerContrast,
        )
    }
}

/** Height limit for the content next to the text of a control. */
@Composable
@ReadOnlyComposable
internal fun iconLimit(): TextUnit = when (CofobTheme.density) {
    CfDensity.Comfortable -> 24.sp
    CfDensity.Compact -> 16.sp
    CfDensity.Dense -> 14.sp
}

/** Limits the height of an icon. The limit follows the font scale. Text has a baseline and keeps its height. */
@Composable
internal fun IconSlot(limit: TextUnit = iconLimit(), content: @Composable () -> Unit) {
    var isText by remember { mutableStateOf(false) }
    Box(
        Modifier.layout { measurable, constraints ->
            val maxHeight = if (isText) constraints.maxHeight else minOf(limit.roundToPx(), constraints.maxHeight)
            val placeable = measurable.measure(constraints.copy(minHeight = 0, maxHeight = maxHeight))
            if (placeable[FirstBaseline] != AlignmentLine.Unspecified) isText = true
            layout(placeable.width, placeable.height) { placeable.place(0, 0) }
        },
    ) {
        content()
    }
}

/** An arc as high as the text. */
@Composable
internal fun Spinner(modifier: Modifier = Modifier) {
    val color = LocalContentColor.current
    val rotation by rememberInfiniteTransition(label = "spinner").animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(tween(durationMillis = 700, easing = LinearEasing)),
        label = "rotation",
    )
    val size = with(LocalDensity.current) { LocalTextStyle.current.fontSize.toDp() }
    Spacer(
        modifier.size(size).drawBehind {
            val stroke = 2.dp.toPx()
            drawArc(
                color = color,
                startAngle = rotation + 45f,
                sweepAngle = 270f,
                useCenter = false,
                topLeft = Offset(stroke / 2, stroke / 2),
                size = Size(this.size.width - stroke, this.size.height - stroke),
                style = Stroke(stroke),
            )
        },
    )
}
