package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.SliderState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import dev.cofob.design.tokens.CfConstants
import kotlin.math.roundToInt

/** Place of the label of a [CfSlider]. */
public enum class CfSliderLayout { Stacked, Inline }

/**
 * Slider for an approximate number.
 *
 * @param onValueCommit gets the number at the end of a change.
 * @param formatValue text of the number, also for screen readers.
 * @param showValue shows the number next to the label.
 */
@Composable
public fun CfSlider(
    value: Float,
    onValueChange: (Float) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..100f,
    step: Float = 1f,
    enabled: Boolean = true,
    hint: String? = null,
    showValue: Boolean = true,
    formatValue: (Float) -> String = { formatNumber(it.toString().toDouble(), '.') },
    layout: CfSliderLayout = CfSliderLayout.Stacked,
    onValueCommit: (Float) -> Unit = {},
) {
    SliderCore(
        value = value,
        onValueChange = onValueChange,
        label = label,
        modifier = modifier,
        valueRange = valueRange,
        step = step,
        enabled = enabled && LocalGroupEnabled.current,
        hint = hint,
        showValue = showValue,
        formatValue = formatValue,
        layout = layout,
        onValueCommit = onValueCommit,
    )
}

/** @param track colors of the whole track. Without it, the track shows the value. */
@Composable
internal fun SliderCore(
    value: Float,
    onValueChange: (Float) -> Unit,
    label: String,
    modifier: Modifier,
    valueRange: ClosedFloatingPointRange<Float>,
    step: Float,
    enabled: Boolean,
    hint: String?,
    showValue: Boolean,
    formatValue: (Float) -> String,
    layout: CfSliderLayout,
    onValueCommit: (Float) -> Unit,
    track: List<Color>? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val text = formatValue(value)
    val latest by rememberUpdatedState(value)
    val slider: @Composable (Modifier) -> Unit = { sliderModifier ->
        ThemedSlider(
            value = value,
            onValueChange = {
                val next = snap(it, valueRange, step)
                if (next != latest) onValueChange(next)
            },
            onValueChangeFinished = { onValueCommit(latest) },
            valueRange = valueRange,
            steps = (((valueRange.endInclusive - valueRange.start) / step).roundToInt() - 1).coerceAtLeast(0),
            enabled = enabled,
            track = track,
            modifier = sliderModifier.semantics {
                contentDescription = label
                stateDescription = text
            },
        )
    }
    // The slider has the label and the value for screen readers.
    val labelText: @Composable (Modifier) -> Unit = {
        Text(
            label,
            it.clearAndSetSemantics {},
            color = colors.textStrong,
            style = cfTextStyle(metrics.fontMd.small, CfConstants.fontWeightSemibold),
        )
    }
    val valueText: @Composable (Modifier) -> Unit = {
        if (showValue) {
            Text(
                text,
                it.clearAndSetSemantics {},
                color = colors.textMuted,
                textAlign = TextAlign.End,
                style = cfTextStyle(metrics.fontMd.small).copy(fontFeatureSettings = "tnum"),
            )
        }
    }
    val labelWidth = LocalLabelWidth.current
    val em = with(LocalDensity.current) { metrics.fontMd.small.toDp() }
    Column(modifier.fillMaxWidth().alpha(if (enabled) 1f else 0.5f)) {
        if (layout == CfSliderLayout.Inline || labelWidth != null) {
            BoxWithConstraints {
                val width = if (labelWidth != null) Modifier.width(labelWidth) else Modifier.widthIn(max = maxWidth * 0.4f)
                Row(
                    horizontalArrangement = Arrangement.spacedBy(metrics.space3),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    labelText(width)
                    slider(Modifier.weight(1f))
                    valueText(Modifier.widthIn(min = em * 2.5f))
                }
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(metrics.space3)) {
                labelText(Modifier.weight(1f).alignByBaseline())
                valueText(Modifier.alignByBaseline())
            }
            slider(Modifier)
        }
        hint?.let { Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small)) }
    }
}

/** The nearest step, without the errors of binary rounding. */
private fun snap(value: Float, range: ClosedFloatingPointRange<Float>, step: Float): Float {
    val size = step.toString().toBigDecimal()
    val start = range.start.toString().toBigDecimal()
    val next = start + size * ((value - range.start) / step).roundToInt().toBigDecimal()
    return next.toFloat().coerceIn(range)
}

@Composable
private fun ThemedSlider(
    value: Float,
    onValueChange: (Float) -> Unit,
    onValueChangeFinished: () -> Unit,
    valueRange: ClosedFloatingPointRange<Float>,
    steps: Int,
    enabled: Boolean,
    track: List<Color>?,
    modifier: Modifier,
) {
    val interactionSource = remember { MutableInteractionSource() }
    val cofob = CofobTheme.style == CfStyle.Cofob
    val state = remember(steps, valueRange) { SliderState(value, steps, valueRange) }
    state.value = value
    Slider(
        state = state,
        onValueChange = onValueChange,
        modifier = modifier,
        enabled = enabled,
        onValueChangeFinished = onValueChangeFinished,
        interactionSource = interactionSource,
        thumb = {
            if (cofob || track != null) {
                Thumb(interactionSource, onColors = track != null)
            } else {
                SliderDefaults.Thumb(interactionSource, enabled = enabled)
            }
        },
        track = {
            when {
                track != null -> ColorTrack(track)
                cofob -> CofobTrack((state.value - valueRange.start) / (valueRange.endInclusive - valueRange.start))
                else -> SliderDefaults.Track(state, enabled = enabled, drawTick = { _, _ -> })
            }
        },
    )
}

@Composable
private fun Thumb(interactionSource: MutableInteractionSource, onColors: Boolean) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = if (onColors) {
        Modifier.background(Color.White, CircleShape).border(1.dp, colors.borderStrong, CircleShape)
    } else {
        Modifier.background(colors.accent, CircleShape)
    }
    // The slider is as high as this box. The thumb of Material has the same height.
    Box(Modifier.height(44.dp), Alignment.Center) {
        Box(
            Modifier
                .size(metrics.space5)
                .focusRing(interactionSource, metrics.radiusFull)
                .hoverable(interactionSource)
                .then(shape),
        )
    }
}

@Composable
private fun CofobTrack(fraction: Float) {
    val colors = CofobTheme.colors
    val thumb = CofobTheme.metrics.space5
    Box(
        Modifier
            .underThumb()
            .fillMaxWidth()
            .height(CofobTheme.metrics.space2)
            .background(colors.surfaceMuted, CircleShape)
            .border(1.dp, colors.borderStrong, CircleShape),
    ) {
        Box(
            Modifier
                .layout { measurable, constraints ->
                    // The end is in the middle of the thumb.
                    val inset = thumb.toPx()
                    val width = ((constraints.maxWidth - inset) * fraction.coerceIn(0f, 1f) + inset / 2).roundToInt()
                    val fill = measurable.measure(Constraints.fixed(width, constraints.maxHeight))
                    layout(fill.width, fill.height) { fill.place(0, 0) }
                }
                .background(colors.accent, CircleShape),
        )
    }
}

/** Material ends the track at the middle of the thumb. This track goes to the edge of the thumb. */
@Composable
private fun Modifier.underThumb(): Modifier {
    val thumb = CofobTheme.metrics.space5
    return layout { measurable, constraints ->
        // A menu asks for the width without a limit.
        val extra = if (constraints.hasBoundedWidth) thumb.roundToPx() else 0
        val track = measurable.measure(constraints.offset(horizontal = extra))
        layout(track.width - extra, track.height) { track.place(-extra / 2, 0) }
    }
}

@Composable
private fun ColorTrack(track: List<Color>) {
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val brush = Brush.horizontalGradient(if (rtl) track.asReversed() else track)
    Box(
        Modifier
            .underThumb()
            .fillMaxWidth()
            .height(CofobTheme.metrics.space3)
            .background(brush, CircleShape)
            .border(1.dp, CofobTheme.colors.borderStrong, CircleShape),
    )
}
