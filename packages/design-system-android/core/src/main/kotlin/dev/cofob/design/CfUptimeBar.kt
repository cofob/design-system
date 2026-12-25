package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** One period of [CfUptimeBar], for example a day. */
@Immutable
public class CfUptimePeriod(
    public val label: String,
    public val status: String,
    public val tone: CfTone = CfTone.Neutral,
    public val description: String? = null,
)

/**
 * One status for each period. A touch shows the details of a period.
 *
 * @param valueLabel text next to the label, for example `99.97%`.
 * @param summary text below the bar. The default is the number of periods with each status.
 */
@Composable
public fun CfUptimeBar(
    label: String,
    periods: List<CfUptimePeriod>,
    modifier: Modifier = Modifier,
    valueLabel: String? = null,
    summary: String = uptimeSummary(periods),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    var active by remember(periods.size) { mutableStateOf<Int?>(null) }
    val interactionSource = remember { MutableInteractionSource() }
    BarWithHeader(label, valueLabel, modifier) {
        if (periods.isNotEmpty()) {
            val barColors = CfTone.entries.map { chartColor(it) }
            val current = active ?: periods.lastIndex
            Canvas(
                Modifier
                    .fillMaxWidth()
                    .height(metrics.space8)
                    .focusRing(interactionSource, metrics.radiusXs)
                    .valueSlider(label, uptimeText(periods[current]), current, periods.lastIndex, valueLabel, summary) { active = it }
                    .onFocusChanged { active = if (it.isFocused) current else null }
                    .focusable(interactionSource = interactionSource)
                    .cursorInput(stays = false) { part ->
                        active = part?.let { (it * periods.size).toInt().coerceAtMost(periods.lastIndex) }
                    },
            ) {
                val gap = if (size.width >= 512.dp.toPx()) 2.dp.toPx() else 1.dp.toPx()
                val width = (size.width - gap * periods.lastIndex) / periods.size
                periods.forEachIndexed { index, period ->
                    val height = size.height * uptimeHeight(period.tone)
                    val place = if (layoutDirection == LayoutDirection.Rtl) periods.lastIndex - index else index
                    val start = Offset(place * (width + gap), size.height - height)
                    drawRoundRect(barColors[period.tone.ordinal], start, Size(width, height), CornerRadius(1.dp.toPx()))
                    if (index == active) {
                        val out = 2.dp.toPx()
                        val outline = Size(width + 2 * out, height + 2 * out)
                        drawRoundRect(colors.textStrong, start - Offset(out, out), outline, CornerRadius(out), Stroke(out))
                    }
                }
            }
        }
        // The bar has these texts for screen readers.
        Box(if (periods.isEmpty()) Modifier else Modifier.clearAndSetSemantics {}) {
            val style = cfTextStyle(metrics.fontSm.small)
            val shown = active?.let { periods[it] }
            // The summary keeps its place.
            Text(summary, Modifier.alpha(if (shown == null) 1f else 0f), colors.textMuted, style = style)
            shown?.let { Text(uptimeText(it), color = colors.textMuted, style = style) }
        }
    }
}

/** A problem is higher, so that the bar does not need its color. */
private fun uptimeHeight(tone: CfTone) = when (tone) {
    CfTone.Neutral -> 0.35f
    CfTone.Accent, CfTone.Info, CfTone.Success -> 0.6f
    CfTone.Warning -> 0.8f
    CfTone.Danger -> 1f
}

internal fun uptimeText(period: CfUptimePeriod): String =
    listOfNotNull("${period.label}: ${period.status}", period.description).joinToString()

internal fun uptimeSummary(periods: List<CfUptimePeriod>): String =
    periods.groupingBy { it.status }.eachCount().entries.sortedByDescending { it.value }.joinToString { "${it.key}: ${it.value}" }
