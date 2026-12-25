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
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonGroupDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.ToggleButton
import androidx.compose.material3.ToggleButtonDefaults
import androidx.compose.material3.ToggleButtonSize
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
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Buttons that turn options on and off, for a toolbar or a filter.
 *
 * @param multiple several options can be on. Without it, a click turns the other options off.
 * @param iconOnly shows only the icons. Screen readers get the labels.
 * @param tooltip shows the label of an icon on hover, on keyboard focus, and after a long press.
 */
@Composable
public fun <T> CfToggleGroup(
    options: List<CfOption<T>>,
    selected: Set<T>,
    onSelectedChange: (Set<T>) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    iconOnly: Boolean = false,
    tooltip: Boolean = false,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
) {
    val segments = options.map { option ->
        val on = option.value in selected
        Segment(option.label, option.icon, option.enabled && enabled && LocalGroupEnabled.current, on) {
            onSelectedChange(
                when {
                    on -> selected - option.value
                    multiple -> selected + option.value
                    else -> setOf(option.value)
                },
            )
        }
    }
    val group = modifier.semantics {
        isTraversalGroup = true
        contentDescription = label
    }
    CofobTheme.style.renderers.ToggleGroup(ToggleGroupProps(segments, size, iconOnly, iconOnly && tooltip), group)
}

internal class ToggleGroupProps(
    val segments: List<Segment>,
    val size: CfSize,
    val iconOnly: Boolean,
    val tooltip: Boolean,
) {
    @Composable
    fun WithTooltip(segment: Segment, content: @Composable () -> Unit) {
        if (tooltip) TooltipArea(segment.label, content = content) else content()
    }
}

private fun Modifier.name(props: ToggleGroupProps, segment: Segment): Modifier =
    if (props.iconOnly) semantics { contentDescription = segment.label } else this

@Composable
internal fun CofobToggleGroup(props: ToggleGroupProps, modifier: Modifier) {
    val gap = Arrangement.spacedBy(CofobTheme.metrics.space1)
    FlowRow(modifier, gap) {
        props.segments.forEach { segment ->
            props.WithTooltip(segment) { CofobToggle(segment, props, Modifier.name(props, segment)) }
        }
    }
}

@Composable
private fun CofobToggle(segment: Segment, props: ToggleGroupProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val shape = RoundedCornerShape(metrics.radiusMd)
    val duration = tween<Color>(CfConstants.durationFast, easing = CfConstants.easeStandard)
    val container by animateColorAsState(
        when {
            segment.selected -> colors.accentSoft
            hovered || pressed -> colors.surfaceMuted
            else -> colors.surfaceRaised
        },
        duration,
        label = "container",
    )
    val border by animateColorAsState(if (segment.selected) colors.accent else colors.border, duration, label = "border")
    val box = controlHeight(props.size)
    Row(
        modifier
            .minimumInteractiveComponentSize()
            .focusRing(interactionSource, metrics.radiusMd)
            .alpha(if (segment.enabled) 1f else 0.55f)
            .background(container, shape)
            .border(1.dp, border, shape)
            .toggleable(
                value = segment.selected,
                interactionSource = interactionSource,
                indication = null,
                enabled = segment.enabled,
                role = Role.Button,
                onValueChange = { segment.onClick() },
            )
            .defaultMinSize(box, box)
            .then(if (props.iconOnly) Modifier else Modifier.padding(horizontal = metrics.space3, vertical = metrics.space1)),
        Arrangement.spacedBy(metrics.space2, Alignment.CenterHorizontally),
        Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(
            LocalContentColor provides if (segment.selected) colors.accent else colors.text,
            LocalTextStyle provides
                cfTextStyle(controlFontSize(props.size), CfConstants.fontWeightSemibold, lineHeight = 1.2f),
        ) {
            segment.icon?.let { IconBox(minOf(metrics.icon5, metrics.iconMaxSize ?: metrics.icon5), it) }
            if (!props.iconOnly) Text(segment.label)
        }
    }
}

@Composable
internal fun SystemToggleGroup(props: ToggleGroupProps, modifier: Modifier) {
    val (size, style) = when (props.size) {
        CfSize.Sm -> ToggleButtonSize.ExtraSmall to MaterialTheme.typography.labelMedium
        CfSize.Md -> ToggleButtonSize.Small to MaterialTheme.typography.labelLarge
        CfSize.Lg -> ToggleButtonSize.Medium to MaterialTheme.typography.titleMedium
    }
    FlowRow(modifier, Arrangement.spacedBy(ButtonGroupDefaults.ConnectedSpaceBetween)) {
        props.segments.forEachIndexed { index, segment ->
            val shapes = when {
                props.segments.size == 1 -> ToggleButtonDefaults.shapesFor(size)
                index == 0 -> ButtonGroupDefaults.connectedLeadingButtonShapes()
                index == props.segments.lastIndex -> ButtonGroupDefaults.connectedTrailingButtonShapes()
                else -> ButtonGroupDefaults.connectedMiddleButtonShapes()
            }
            props.WithTooltip(segment) {
                ToggleButton(
                    checked = segment.selected,
                    onCheckedChange = { segment.onClick() },
                    modifier = Modifier.name(props, segment),
                    buttonSize = size,
                    enabled = segment.enabled,
                    icon = if (props.iconOnly) null else segment.icon,
                    shapes = shapes,
                ) {
                    if (props.iconOnly) segment.icon?.invoke() else Text(segment.label, style = style)
                }
            }
        }
    }
}
