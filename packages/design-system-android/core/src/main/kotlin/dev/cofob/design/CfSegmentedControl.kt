package dev.cofob.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Two to five short options in one line. Exactly one of them is on.
 *
 * @param labelHidden only screen readers get [label].
 * @param fullWidth the options fill the available width.
 */
@Composable
public fun <T : Any> CfSegmentedControl(
    options: List<CfOption<T>>,
    selected: T,
    onSelectedChange: (T) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    labelHidden: Boolean = false,
    fullWidth: Boolean = false,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
) {
    val group = Modifier.selectableGroup().semantics { if (labelHidden) contentDescription = label }
    GroupParts(label.takeUnless { labelHidden }, null, null, enabled, modifier, sideLabel = true) {
        val segments = options.map { option ->
            Segment(option.label, option.icon, option.enabled && LocalGroupEnabled.current, option.value == selected) {
                onSelectedChange(option.value)
            }
        }
        CofobTheme.style.renderers.SegmentedControl(SegmentsProps(segments, size, fullWidth), group)
    }
}

internal class Segment(
    val label: String,
    val icon: (@Composable () -> Unit)?,
    val enabled: Boolean,
    val selected: Boolean,
    val onClick: () -> Unit,
)

internal class SegmentsProps(val segments: List<Segment>, val size: CfSize, val fullWidth: Boolean)

@Composable
internal fun CofobSegmentedControl(props: SegmentsProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val gap = Arrangement.spacedBy(metrics.space0_5)
    FlowRow(
        modifier
            .minimumInteractiveComponentSize()
            .then(if (props.fullWidth) Modifier.fillMaxWidth() else Modifier)
            .background(colors.surfaceMuted, RoundedCornerShape(metrics.radiusMd))
            .border(1.dp, colors.border, RoundedCornerShape(metrics.radiusMd))
            .padding(metrics.space0_5 + 1.dp),
        gap,
        gap,
    ) {
        props.segments.forEach {
            CofobSegment(it, props.size, if (props.fullWidth) Modifier.weight(1f) else Modifier)
        }
    }
}

@Composable
private fun CofobSegment(segment: Segment, size: CfSize, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val shape = RoundedCornerShape(metrics.radiusSm)
    val duration = tween<Color>(CfConstants.durationFast, easing = CfConstants.easeStandard)
    val container by animateColorAsState(
        if (segment.selected) colors.surfaceRaised else colors.surfaceRaised.copy(alpha = 0f),
        duration,
        label = "container",
    )
    val border by animateColorAsState(
        if (segment.selected) colors.accent else colors.accent.copy(alpha = 0f),
        duration,
        label = "border",
    )
    val content = when {
        segment.selected -> colors.accent
        hovered || pressed -> colors.textStrong
        else -> colors.textMuted
    }
    val horizontal = when (size) {
        CfSize.Sm -> metrics.space3
        CfSize.Md -> metrics.space4
        CfSize.Lg -> metrics.space5
    }
    Row(
        modifier
            .focusRing(interactionSource, metrics.radiusSm)
            .alpha(if (segment.enabled) 1f else 0.52f)
            .background(container, shape)
            .border(1.dp, border, shape)
            .selectable(
                selected = segment.selected,
                interactionSource = interactionSource,
                indication = null,
                enabled = segment.enabled,
                role = Role.RadioButton,
                onClick = segment.onClick,
            )
            .heightIn(min = controlHeight(size) - metrics.space0_5 * 2 - 2.dp)
            .padding(horizontal = horizontal, vertical = metrics.controlPaddingBlockSm),
        Arrangement.spacedBy(metrics.space2, Alignment.CenterHorizontally),
        Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(
            LocalContentColor provides content,
            LocalTextStyle provides cfTextStyle(controlFontSize(size), CfConstants.fontWeightSemibold, lineHeight = 1.2f),
        ) {
            segment.icon?.let { TextSizedIcon(it) }
            Text(segment.label, textAlign = TextAlign.Center)
        }
    }
}

@Composable
internal fun SystemSegmentedControl(props: SegmentsProps, modifier: Modifier) {
    val style = when (props.size) {
        CfSize.Sm -> MaterialTheme.typography.labelMedium
        CfSize.Md -> MaterialTheme.typography.labelLarge
        CfSize.Lg -> MaterialTheme.typography.titleMedium
    }
    SingleChoiceSegmentedButtonRow(modifier.then(if (props.fullWidth) Modifier.fillMaxWidth() else Modifier)) {
        props.segments.forEachIndexed { index, segment ->
            SegmentedButton(
                selected = segment.selected,
                onClick = segment.onClick,
                shape = SegmentedButtonDefaults.itemShape(index, props.segments.size),
                enabled = segment.enabled,
                icon = { segment.icon?.invoke() ?: SegmentedButtonDefaults.Icon(segment.selected) },
            ) {
                Text(segment.label, style = style)
            }
        }
    }
}
