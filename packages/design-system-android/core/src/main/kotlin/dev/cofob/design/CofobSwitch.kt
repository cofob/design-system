package dev.cofob.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.times
import dev.cofob.design.tokens.CfConstants

@Composable
internal fun CofobSwitch(props: SwitchProps, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val textStyle = cfTextStyle(controlFontSize(props.size))
    SwitchColumn(modifier, props.error) { state ->
        Row(
            modifier = state
                .toggleable(
                    value = props.checked,
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = props.enabled,
                    role = Role.Switch,
                    onValueChange = props.onCheckedChange,
                )
                .heightIn(min = LocalMinimumInteractiveComponentSize.current)
                .wrapContentHeight(),
            horizontalArrangement = Arrangement.spacedBy(metrics.space2),
        ) {
            val alpha = Modifier.alpha(if (props.enabled) 1f else 0.52f)
            val scale = choiceScale(props.size)
            val trackHeight = scale * (metrics.icon4_5 + 4.dp)
            val lineHeight = with(LocalDensity.current) { (textStyle.fontSize * textStyle.lineHeight.value).toDp() }
            // The track is in the middle of the first line.
            SwitchTrack(
                props.checked,
                scale,
                Modifier
                    .padding(top = ((lineHeight - trackHeight) / 2).coerceAtLeast(0.dp))
                    .focusRing(interactionSource, metrics.radiusFull)
                    .then(alpha),
            )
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

/** The switch with its message. */
@Composable
internal fun SwitchColumn(modifier: Modifier, error: String?, row: @Composable (state: Modifier) -> Unit) {
    Column(modifier) {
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
