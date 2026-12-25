package dev.cofob.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.times
import dev.cofob.design.tokens.CfConstants

/** A switch, a checkbox, or a radio button with its label. */
@Composable
internal fun CofobChoice(props: ChoiceProps, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val textStyle = cfTextStyle(controlFontSize(props.size))
    ChoiceColumn(modifier, props.error) { state ->
        Row(
            modifier = state
                .choice(props, interactionSource, indication = null)
                .heightIn(min = LocalMinimumInteractiveComponentSize.current)
                .wrapContentHeight(),
            horizontalArrangement = Arrangement.spacedBy(metrics.space2),
        ) {
            val alpha = Modifier.alpha(if (props.enabled) 1f else 0.52f)
            val scale = choiceScale(props.size)
            val markHeight = scale * if (props.role == Role.Switch) metrics.icon4_5 + 4.dp else metrics.icon4_5
            val lineHeight = with(LocalDensity.current) { textStyle.fontSize.toDp() } * textStyle.lineHeight.value
            // The mark is in the middle of the first line.
            val mark = Modifier
                .padding(top = ((lineHeight - markHeight) / 2).coerceAtLeast(0.dp))
                .focusRing(interactionSource, if (props.role == Role.Checkbox) metrics.radiusXs else metrics.radiusFull)
                .then(alpha)
            when (props.role) {
                Role.Switch -> SwitchTrack(props.state == ToggleableState.On, scale, mark)
                Role.Checkbox -> CheckboxMark(props.state, props.invalid, scale * metrics.icon4_5, mark)
                else -> RadioMark(props.state == ToggleableState.On, scale * metrics.icon4_5, mark)
            }
            Column(alpha.weight(1f, fill = false)) {
                CompositionLocalProvider(LocalTextStyle provides textStyle) {
                    Row(verticalAlignment = Alignment.CenterVertically, content = props.label)
                }
                props.description?.let {
                    Text(it, color = CofobTheme.colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
                }
            }
        }
    }
}

/** The control with its message. */
@Composable
internal fun ChoiceColumn(modifier: Modifier, error: String?, row: @Composable (state: Modifier) -> Unit) {
    // In a field layout, the control is below the other controls.
    val start = LocalLabelWidth.current?.let { it + CofobTheme.metrics.space3 } ?: 0.dp
    Column(modifier.padding(start = start)) {
        CompositionLocalProvider(LocalContentColor provides CofobTheme.colors.text) {
            row(if (error != null) Modifier.semantics { error(error) } else Modifier)
        }
        error?.let { ErrorText(it) }
    }
}

/** Scale of the mark of a switch, checkbox, or radio. */
internal fun choiceScale(size: CfSize): Float = when (size) {
    CfSize.Sm -> 0.875f
    CfSize.Md -> 1f
    CfSize.Lg -> 1.25f
}

@Composable
private fun SwitchTrack(checked: Boolean, scale: Float, modifier: Modifier) {
    val colors = CofobTheme.colors
    val unit = CofobTheme.metrics.icon4_5
    val duration = CfConstants.durationNormal
    val track by animateColorAsState(
        if (checked) colors.accent else colors.surfaceMuted,
        tween(duration, easing = CfConstants.easeEmphasized),
        label = "track",
    )
    val border by animateColorAsState(
        if (checked) colors.accent else colors.borderStrong,
        tween(duration, easing = CfConstants.easeStandard),
        label = "border",
    )
    val thumb by animateColorAsState(
        if (checked) colors.accentContrast else colors.textSubtle,
        tween(duration, easing = CfConstants.easeStandard),
        label = "thumb",
    )
    val position by animateDpAsState(
        if (checked) scale * unit * (1.1f / 1.125f) else 0.dp,
        tween(duration, easing = CfConstants.easeEmphasized),
        label = "position",
    )
    Box(
        modifier
            .size(width = scale * (unit * 2 + 4.dp), height = scale * (unit + 4.dp))
            .background(track, CircleShape)
            .border(1.dp, border, CircleShape)
            .padding(horizontal = scale * 2.dp + 1.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        Box(
            Modifier
                .offset { IntOffset(position.roundToPx(), 0) }
                .size(scale * (unit - 2.dp))
                .background(thumb, CircleShape),
        )
    }
}

@Composable
private fun CheckboxMark(state: ToggleableState, invalid: Boolean, size: Dp, modifier: Modifier) {
    val colors = CofobTheme.colors
    val on = state != ToggleableState.Off
    val fill by markColor(if (on) colors.accent else colors.surfaceRaised)
    val border by markColor(
        when {
            on -> colors.accent
            invalid -> colors.danger
            else -> colors.borderStrong
        },
    )
    val progress by animateFloatAsState(
        if (on) 1f else 0f,
        tween(CfConstants.durationNormal, easing = CfConstants.easeEmphasized),
        label = "mark",
    )
    val shape = RoundedCornerShape(CofobTheme.metrics.radiusXs)
    Canvas(modifier.size(size).background(fill, shape).border(1.dp, border, shape)) {
        if (progress == 0f) return@Canvas
        val unit = this.size.width / 18
        val stroke = Stroke(2.dp.toPx())
        scale(0.6f + 0.4f * progress) {
            val path = Path().apply {
                if (state == ToggleableState.Indeterminate) {
                    moveTo(4.6f * unit, 9 * unit)
                    lineTo(13.4f * unit, 9 * unit)
                } else {
                    moveTo(4.4f * unit, 9.2f * unit)
                    lineTo(7.4f * unit, 12.2f * unit)
                    lineTo(13.6f * unit, 6 * unit)
                }
            }
            drawPath(path, colors.accentContrast, alpha = progress, style = stroke)
        }
    }
}

@Composable
private fun RadioMark(selected: Boolean, size: Dp, modifier: Modifier) {
    val colors = CofobTheme.colors
    val border by markColor(if (selected) colors.accent else colors.borderStrong)
    val progress by animateFloatAsState(
        if (selected) 1f else 0f,
        tween(CfConstants.durationNormal, easing = CfConstants.easeEmphasized),
        label = "mark",
    )
    Canvas(modifier.size(size).background(colors.surfaceRaised, CircleShape).border(1.dp, border, CircleShape)) {
        val radius = this.size.width * (0.5f / 1.125f) / 2
        drawCircle(colors.accent, radius * (0.5f + 0.5f * progress), alpha = progress)
    }
}

@Composable
private fun markColor(color: Color): State<Color> = animateColorAsState(
    color,
    tween(CfConstants.durationNormal, easing = CfConstants.easeStandard),
    label = "color",
)
