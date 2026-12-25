package dev.cofob.design

import androidx.compose.animation.core.EaseInOut
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.ProgressIndicatorDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import dev.cofob.design.tokens.CfMetrics

/**
 * Progress of a task that ends. For a measurement, use [CfMeter].
 *
 * @param value from 0 to [max]. Null means that the length of the task is unknown.
 * @param valueLabel text of the value. The default is the percentage.
 * @param animated the bar pulses while the task runs.
 */
@Composable
public fun CfProgress(
    value: Float?,
    modifier: Modifier = Modifier,
    label: String? = null,
    max: Float = 1f,
    showValue: Boolean = true,
    valueLabel: String? = null,
    animated: Boolean = false,
) {
    val fraction = value?.let { (it / max).coerceIn(0f, 1f) }
    val text = valueLabel ?: fraction?.let { formatPercent(it) }
    BarWithHeader(label, text.takeIf { showValue }, modifier) {
        val named = Modifier.fillMaxWidth().height(CofobTheme.metrics.barHeight).semantics {
            label?.let { contentDescription = it }
            text?.let { stateDescription = it }
        }
        ProgressTrack(fraction, named, if (animated) Modifier.pulse(from = 0.58f, durationMillis = 1400) else Modifier)
    }
}

/** The bar of [CfProgress]. */
@Composable
internal fun ProgressTrack(fraction: Float?, modifier: Modifier, animation: Modifier = Modifier) {
    val colors = CofobTheme.colors
    val cofob = CofobTheme.style == CfStyle.Cofob
    val track = if (cofob) colors.border else ProgressIndicatorDefaults.linearTrackColor
    val gap = if (cofob) 0.dp else ProgressIndicatorDefaults.LinearIndicatorTrackGapSize
    if (fraction == null) {
        LinearProgressIndicator(modifier, colors.accent, track, gapSize = gap)
    } else {
        LinearProgressIndicator(
            { fraction },
            modifier.then(animation),
            colors.accent,
            track,
            gapSize = gap,
            drawStopIndicator = {
                if (!cofob) ProgressIndicatorDefaults.drawStopIndicator(this, 4.dp, colors.accent, StrokeCap.Round)
            },
        )
    }
}

internal val CfMetrics.barHeight: Dp get() = 10.dp * densityScale

/** The name and the value above a bar. */
@Composable
internal fun BarWithHeader(label: String?, value: String?, modifier: Modifier, bar: @Composable () -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Column(modifier.semantics(mergeDescendants = true) {}, Arrangement.spacedBy(metrics.space2)) {
        if (label != null || value != null) {
            // The bar has the same texts.
            Row(Modifier.clearAndSetSemantics {}, Arrangement.spacedBy(metrics.space3)) {
                Text(
                    label.orEmpty(),
                    Modifier.weight(1f).alignByBaseline(),
                    colors.textStrong,
                    fontWeight = CfConstants.fontWeightSemibold,
                )
                value?.let {
                    val style = cfTextStyle(metrics.fontSm.small).copy(fontFeatureSettings = "tnum")
                    Text(it, Modifier.alignByBaseline(), colors.textMuted, style = style)
                }
            }
        }
        bar()
    }
}

@Composable
internal fun Modifier.pulse(from: Float, durationMillis: Int): Modifier {
    val alpha = rememberInfiniteTransition(label = "pulse").animateFloat(
        from,
        1f,
        infiniteRepeatable(tween(durationMillis / 2, easing = EaseInOut), RepeatMode.Reverse),
        label = "alpha",
    )
    return graphicsLayer { this.alpha = alpha.value }
}
