package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import java.time.Instant
import java.time.ZoneId
import java.util.Locale
import kotlin.math.roundToInt

/** A value of [CfLineChartSeries]. A null [y] makes a gap. */
@Immutable
public class CfLineChartPoint(public val x: Double, public val y: Double?) {
    /** A point of a chart with [CfLineChartXType.Time]. */
    public constructor(time: Instant, y: Double?) : this(time.toEpochMilli().toDouble(), y)
}

/**
 * One line of [CfLineChart].
 *
 * @param points from the smallest position to the largest.
 * @param tone replaces the color that the order of the series gives.
 * @param area fills the space between the line and zero.
 * @param muted a quiet line for comparison, without a value at the cursor.
 */
@Immutable
public class CfLineChartSeries(
    public val label: String,
    public val points: List<CfLineChartPoint>,
    public val tone: CfTone? = null,
    public val area: Boolean = false,
    public val muted: Boolean = false,
)

public enum class CfLineChartAxis { X, Y }

/** A line behind the series, or a band if it has an end. */
@Immutable
public class CfLineChartReference(
    public val label: String,
    public val from: Double,
    public val to: Double? = null,
    public val axis: CfLineChartAxis = CfLineChartAxis.X,
) {
    public constructor(label: String, from: Instant, to: Instant? = null) :
        this(label, from.toEpochMilli().toDouble(), to?.toEpochMilli()?.toDouble())
}

/** With [Time], the positions are milliseconds of the Unix time. */
public enum class CfLineChartXType { Number, Time }

/** [Hover]: the cursor goes away with the finger or the mouse. [Press]: it stays at the last place. */
public enum class CfLineChartCursorMode { Hover, Press }

/**
 * Lines of numbers along an axis. For a small line without axes, use [CfSparkline].
 *
 * @param labelHidden only screen readers get [label].
 * @param xLabel name of the horizontal axis. It is also before the position at the cursor.
 * @param minY value at the bottom. The default is zero, or the smallest value below it.
 * @param references lines and bands behind the series.
 * @param step distance between two places of the cursor. The default is the points.
 * @param showLineLabels shows the names at the lines, where there is space.
 * @param emptyLabel text of a missing value.
 * @param plotHeight height without the axes.
 * @param minAxisWidth smallest width of the vertical axis, so that charts under each other start at the same place.
 */
@Composable
public fun CfLineChart(
    series: List<CfLineChartSeries>,
    label: String,
    cursor: Double?,
    onCursorChange: (Double?) -> Unit,
    modifier: Modifier = Modifier,
    labelHidden: Boolean = false,
    xType: CfLineChartXType = CfLineChartXType.Number,
    xLabel: String? = null,
    yLabel: String? = null,
    formatX: ((Double) -> String)? = null,
    formatY: ((Double) -> String)? = null,
    minY: Double? = null,
    maxY: Double? = null,
    references: List<CfLineChartReference> = emptyList(),
    step: Double? = null,
    showLineLabels: Boolean = false,
    cursorMode: CfLineChartCursorMode = CfLineChartCursorMode.Hover,
    emptyLabel: String = stringResource(R.string.cf_no_data),
    timeZone: ZoneId = ZoneId.systemDefault(),
    locale: Locale = currentLocale(),
    plotHeight: Dp = 256.dp * CofobTheme.metrics.densityScale,
    minAxisWidth: Dp = 0.dp,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val data = remember(series, minY, maxY, references, step) { LineChartData(series, minY, maxY, references, step) }
    val formats = remember(data, xType, formatX, formatY, timeZone, locale) {
        LineChartFormats(data, xType, formatX, formatY, timeZone, locale)
    }
    val at = cursor?.takeIf { data.positions.isNotEmpty() && it in data.minX..data.maxX }
    val position = at ?: data.positions.lastOrNull()
    val text = position?.let { listOfNotNull(xLabel, formats.position(it)).joinToString(" ") }.orEmpty()
    val values = data.read.map { line -> line to position?.let { line.valueAt(it) } }
    fun valueText(value: Double?) = value?.let(formats.value) ?: emptyLabel
    val spoken = "$text: " + values.joinToString { (line, value) -> "${line.label} ${valueText(value)}" }
    val palette = listOf(colors.accent, colors.series2, colors.series3, colors.series4)
    val tones = CfTone.entries.map { chartColor(it) }
    val looks = data.lines.map { line ->
        val color = when {
            line.tone != null -> tones[line.tone.ordinal]
            line.slot == null -> colors.textSubtle
            else -> palette[line.slot % palette.size]
        }
        LineLook(color, line.slot)
    }
    val style = cfTextStyle(metrics.fontSm.small).copy(color = colors.textMuted, fontFeatureSettings = "tnum")
    Column(modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space2)) {
        // The plot has these texts for screen readers.
        FlowRow(Modifier.fillMaxWidth().clearAndSetSemantics {}, Arrangement.SpaceBetween) {
            if (!labelHidden) {
                Text(label, color = colors.textStrong, style = cfTextStyle(metrics.fontMd.small, CfConstants.fontWeightSemibold))
            }
            Text(text, Modifier.align(Alignment.CenterVertically), style = style)
        }
        if (position != null) {
            FlowRow(
                Modifier.clearAndSetSemantics {},
                Arrangement.spacedBy(metrics.space5),
                Arrangement.spacedBy(metrics.space1),
            ) {
                values.forEach { (line, value) ->
                    // The width of the longest value, so that the legend does not move.
                    val longest = remember(line, formats, emptyLabel) {
                        line.sample().map(::valueText).maxByOrNull { it.length }.orEmpty()
                    }
                    LegendItem(line.label, valueText(value), longest, looks[data.lines.indexOf(line)], style)
                }
            }
        }
        // The axis goes from left to right in all languages.
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            val small = style.copy(fontSize = metrics.fontXs.small)
            Column {
                yLabel?.let { Text(it, Modifier.clearAndSetSemantics {}, style = small) }
                LineChartPlot(
                    data, formats, looks, xType, showLineLabels, at, position, values.map { it.second }, emptyLabel, small, timeZone,
                    plotHeight, minAxisWidth,
                ) { plotPlace ->
                    val interactionSource = remember { MutableInteractionSource() }
                    if (position != null) {
                        val index = data.nearest(position)
                        Spacer(
                            plotPlace
                                .focusRing(interactionSource, 1.dp)
                                .valueSlider(label, spoken, index, data.positions.lastIndex) { onCursorChange(data.positions[it]) }
                                .onFocusChanged {
                                    if (!it.isFocused && cursorMode == CfLineChartCursorMode.Hover) onCursorChange(null)
                                }
                                .focusable(interactionSource = interactionSource)
                                .cursorInput(cursorMode == CfLineChartCursorMode.Press) { part ->
                                    onCursorChange(part?.let { data.positionAt(it.toDouble()) })
                                },
                        )
                    } else {
                        Spacer(plotPlace.semantics { contentDescription = "$label: $emptyLabel" })
                    }
                }
                xLabel?.let { Text(it, Modifier.fillMaxWidth().clearAndSetSemantics {}, textAlign = TextAlign.End, style = small) }
            }
        }
    }
}

/** [CfLineChart] that keeps its own cursor. */
@Composable
public fun CfLineChart(
    series: List<CfLineChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    labelHidden: Boolean = false,
    xType: CfLineChartXType = CfLineChartXType.Number,
    xLabel: String? = null,
    yLabel: String? = null,
    formatX: ((Double) -> String)? = null,
    formatY: ((Double) -> String)? = null,
    minY: Double? = null,
    maxY: Double? = null,
    references: List<CfLineChartReference> = emptyList(),
    step: Double? = null,
    showLineLabels: Boolean = false,
    cursorMode: CfLineChartCursorMode = CfLineChartCursorMode.Hover,
    emptyLabel: String = stringResource(R.string.cf_no_data),
    timeZone: ZoneId = ZoneId.systemDefault(),
    locale: Locale = currentLocale(),
    plotHeight: Dp = 256.dp * CofobTheme.metrics.densityScale,
    minAxisWidth: Dp = 0.dp,
) {
    var cursor by remember { mutableStateOf<Double?>(null) }
    CfLineChart(
        series, label, cursor, { cursor = it }, modifier, labelHidden, xType, xLabel, yLabel, formatX, formatY, minY, maxY,
        references, step, showLineLabels, cursorMode, emptyLabel, timeZone, locale, plotHeight, minAxisWidth,
    )
}

/** Color and dash of a line. A reader can tell eight of them apart. */
private class LineLook(val color: Color, private val slot: Int?) {
    fun dash(density: Density): PathEffect? {
        val lengths = when (slot?.rem(8)) {
            1, 6 -> listOf(7, 3)
            2, 4 -> listOf(2, 3)
            3, 5 -> listOf(9, 3, 2, 3)
            else -> return null
        }
        return PathEffect.dashPathEffect(with(density) { lengths.map { it.dp.toPx() }.toFloatArray() })
    }
}

@Composable
private fun LegendItem(name: String, value: String, longest: String, look: LineLook, style: TextStyle) {
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2), verticalAlignment = Alignment.CenterVertically) {
        Canvas(Modifier.size(24.dp, 8.dp)) {
            val line = listOf(Offset(1.dp.toPx(), center.y), Offset(size.width - 1.dp.toPx(), center.y))
            drawRuns(listOf(line), look.color, 2.dp.toPx(), look.dash(this))
        }
        Text(name, Modifier.weight(1f, fill = false), style = style)
        Box {
            val strong = style.copy(color = CofobTheme.colors.textStrong, fontWeight = CfConstants.fontWeightSemibold)
            Text(longest, Modifier.alpha(0f), style = strong)
            Text(value, style = strong)
        }
    }
}

/** Axes, references, lines, and cursor. [input] gets the place of the plot. */
@Composable
private fun LineChartPlot(
    data: LineChartData,
    formats: LineChartFormats,
    looks: List<LineLook>,
    xType: CfLineChartXType,
    showLineLabels: Boolean,
    cursor: Double?,
    position: Double?,
    values: List<Double?>,
    emptyLabel: String,
    style: TextStyle,
    timeZone: ZoneId,
    plotHeight: Dp,
    minAxisWidth: Dp,
    input: @Composable (Modifier) -> Unit,
) {
    val colors = CofobTheme.colors
    val measurer = rememberTextMeasurer(64)
    BoxWithConstraints {
        val density = LocalDensity.current
        val chart = remember(data, formats, showLineLabels, maxWidth, plotHeight, minAxisWidth, style, density) {
            val measure = { text: String -> measurer.measure(text, style, maxLines = 1) }
            with(density) {
                LineChartLayout(
                    data, formats, xType, timeZone, showLineLabels, maxWidth.toPx(), plotHeight.toPx(), minAxisWidth.toPx(),
                    axisGap = 8.dp.toPx(), measure,
                )
            }
        }
        Canvas(Modifier.fillMaxWidth().height(with(density) { chart.height.toDp() })) {
            val dashed = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 3.dp.toPx()))
            chart.yTicks.forEach { (y, text) ->
                drawLine(colors.border, Offset(chart.left, y), Offset(size.width, y), 1.dp.toPx())
                drawText(text, topLeft = Offset(chart.left - 8.dp.toPx() - text.size.width, y - text.size.height / 2))
            }
            chart.xTicks.forEach { (x, text) -> drawText(text, topLeft = Offset(x, chart.xTextTop)) }
            chart.references.forEach { band ->
                if (band.isBand) {
                    drawRect(colors.textSubtle, band.area.topLeft, band.area.size, alpha = 0.12f)
                } else {
                    drawLine(colors.textSubtle, band.area.topLeft, band.area.bottomRight, 1.5.dp.toPx(), pathEffect = dashed)
                }
            }
            // The quiet lines are behind the others.
            chart.runs.withIndex().sortedByDescending { data.lines[it.index].muted }.forEach { (index, runs) ->
                val line = data.lines[index]
                val look = looks[index]
                clipRect(chart.left, chart.top, size.width, chart.bottom) {
                    if (line.area) {
                        runs.filter { it.size > 1 }.forEach { drawPath(areaPath(it, chart.baseline), look.color, alpha = 0.12f) }
                    }
                }
                val reach = 1.dp.toPx()
                clipRect(chart.left - reach, chart.top - reach, size.width + reach, chart.bottom + reach) {
                    drawRuns(runs, look.color, if (line.muted) reach else 2 * reach, look.dash(this))
                }
            }
            val halo = Shadow(colors.canvas, blurRadius = 4.dp.toPx())
            chart.lineLabels.forEach { (place, text, index) ->
                val color = if (data.lines[index].muted) colors.textMuted else colors.textStrong
                drawText(text, color, place, shadow = halo)
            }
            chart.references.forEach { drawText(it.text, colors.text, it.textPlace, shadow = halo) }
            if (position == null) {
                val text = measurer.measure(emptyLabel, style)
                val middle = Offset((chart.left + size.width) / 2, (chart.top + chart.bottom) / 2)
                drawText(text, topLeft = middle - Offset(text.size.width / 2f, text.size.height / 2f))
                return@Canvas
            }
            val x = chart.toX(position)
            if (cursor != null) drawLine(colors.textStrong, Offset(x, chart.top), Offset(x, chart.bottom), 1.dp.toPx())
            data.read.forEachIndexed { index, line ->
                val value = values[index]?.takeIf { it in chart.limits } ?: return@forEachIndexed
                val center = Offset(x, chart.toY(value))
                drawCircle(colors.canvas, 6.dp.toPx(), center)
                drawCircle(looks[data.lines.indexOf(line)].color, 4.dp.toPx(), center)
            }
        }
        val place = with(density) {
            Modifier
                .offset { IntOffset(chart.left.roundToInt(), chart.top.roundToInt()) }
                .size((maxWidth.toPx() - chart.left).toDp(), plotHeight)
        }
        input(place)
    }
}
