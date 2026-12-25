package dev.cofob.design

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.toRect
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlin.math.abs

/**
 * A measurement in a range, for example the use of a disk. For a task that ends, use [CfProgress].
 *
 * @param low end of the low part of the range.
 * @param high start of the high part of the range.
 * @param optimum the best value. The color of the bar shows how far [value] is from its part of the range.
 * @param showThresholds marks at [low] and [high].
 * @param valueLabel text of the value. The default is the percentage.
 */
@Composable
public fun CfMeter(
    value: Float,
    modifier: Modifier = Modifier,
    label: String? = null,
    min: Float = 0f,
    max: Float = 100f,
    low: Float? = null,
    high: Float? = null,
    optimum: Float? = null,
    showThresholds: Boolean = true,
    showValue: Boolean = true,
    valueLabel: String? = null,
) {
    val colors = CofobTheme.colors
    val fraction = ((value - min) / (max - min)).coerceIn(0f, 1f)
    val text = valueLabel ?: formatPercent(fraction)
    val state = when (meterLevel(value, min, max, low, high, optimum)) {
        MeterLevel.Good -> null
        MeterLevel.Warning -> stringResource(R.string.cf_meter_warning)
        MeterLevel.Bad -> stringResource(R.string.cf_meter_bad)
    }
    val color = when (meterLevel(value, min, max, low, high, optimum)) {
        MeterLevel.Good -> if (low == null && high == null) colors.accent else colors.success
        MeterLevel.Warning -> colors.warning
        MeterLevel.Bad -> colors.danger
    }
    val marks = if (showThresholds) listOfNotNull(low, high).filter { it > min && it < max } else emptyList()
    BarWithHeader(label, text.takeIf { showValue }, modifier) {
        Spacer(
            Modifier
                .fillMaxWidth()
                .height(CofobTheme.metrics.barHeight)
                .semantics {
                    label?.let { contentDescription = it }
                    stateDescription = listOfNotNull(text, state).joinToString()
                    progressBarRangeInfo = ProgressBarRangeInfo(value.coerceIn(min, max), min..max)
                }
                .drawBehind {
                    val rtl = layoutDirection == LayoutDirection.Rtl
                    val corner = CornerRadius(size.height / 2)
                    drawRoundRect(colors.border, cornerRadius = corner)
                    val width = size.width * fraction
                    clipPath(Path().apply { addRoundRect(RoundRect(size.toRect(), corner)) }) {
                        val left = if (rtl) size.width - width else 0f
                        drawRoundRect(color, Offset(left, 0f), Size(width, size.height), corner)
                    }
                    marks.forEach { mark ->
                        val x = size.width * (mark - min) / (max - min)
                        val line = 2.dp.toPx()
                        val reach = 3.dp.toPx()
                        drawRect(
                            colors.textStrong,
                            Offset((if (rtl) size.width - x else x) - line / 2, -reach),
                            Size(line, size.height + 2 * reach),
                        )
                    }
                },
        )
    }
}

internal enum class MeterLevel { Good, Warning, Bad }

/** The rules of `meter` in HTML: the part of the range with [optimum] is good, the next one is a warning. */
internal fun meterLevel(value: Float, min: Float, max: Float, low: Float?, high: Float?, optimum: Float?): MeterLevel {
    val lower = low ?: min
    val upper = high ?: max
    val best = optimum ?: ((min + max) / 2)
    fun part(number: Float) = when {
        number < lower -> 0
        number > upper -> 2
        else -> 1
    }
    val distance = abs(part(value) - part(best))
    // If the best values are in the middle, both sides are a warning.
    return MeterLevel.entries[distance]
}
