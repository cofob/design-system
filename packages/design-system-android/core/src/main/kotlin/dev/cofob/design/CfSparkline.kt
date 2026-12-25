package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.add
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/**
 * A small line without axes, for example in a table.
 *
 * @param values from the start to the end. Null makes a gap.
 * @param label text for screen readers, for example `Requests: up from 12 to 48`.
 * @param min value at the bottom edge. The default is the smallest value.
 * @param max value at the top edge. The default is the largest value.
 * @param area fills the space below the line.
 */
@Composable
public fun CfSparkline(
    values: List<Float?>,
    label: String,
    modifier: Modifier = Modifier,
    min: Float? = null,
    max: Float? = null,
    tone: CfTone = CfTone.Accent,
    area: Boolean = false,
) {
    val color = chartColor(tone)
    Canvas(modifier.fillMaxWidth().height(CofobTheme.metrics.space8).semantics { contentDescription = label }) {
        val line = 2.dp.toPx()
        val runs = sparklineRuns(values, min, max, Size(size.width, size.height - 2 * line)).map { run ->
            run.map { Offset(if (layoutDirection == LayoutDirection.Rtl) size.width - it.x else it.x, it.y + line) }
        }
        if (area) runs.filter { it.size > 1 }.forEach { drawPath(areaPath(it, size.height), color, alpha = 0.16f) }
        drawRuns(runs, color, line)
    }
}

/** The points of each part of the line between two gaps. */
internal fun sparklineRuns(values: List<Float?>, min: Float?, max: Float?, size: Size): List<List<Offset>> {
    val known = values.filter { it.isNumber() }.filterNotNull()
    val low = min ?: known.minOrNull() ?: 0f
    val high = max ?: known.maxOrNull() ?: 0f
    val points = values.mapIndexed { index, value ->
        if (value == null || !value.isNumber()) return@mapIndexed null
        val share = if (high > low) ((value - low) / (high - low)).coerceIn(0f, 1f) else 0.5f
        val x = if (values.size > 1) index / values.lastIndex.toFloat() else 0.5f
        Offset(x * size.width, (1 - share) * size.height)
    }
    return splitRuns(points)
}

private fun Float?.isNumber() = this != null && isFinite()

/** The parts of the list between the nulls. */
internal fun <T : Any> splitRuns(points: List<T?>): List<List<T>> = buildList {
    var run = mutableListOf<T>()
    (points + null).forEach { point ->
        if (point != null) {
            run += point
        } else if (run.isNotEmpty()) {
            add(run)
            run = mutableListOf()
        }
    }
}

internal fun linePath(points: List<Offset>): Path = Path().apply {
    points.forEachIndexed { index, point -> if (index == 0) moveTo(point.x, point.y) else lineTo(point.x, point.y) }
}

internal fun areaPath(points: List<Offset>, baseline: Float): Path = linePath(points).apply {
    lineTo(points.last().x, baseline)
    lineTo(points.first().x, baseline)
    close()
}

/** A line for each run, and a dot for a value without a neighbor. */
internal fun DrawScope.drawRuns(runs: List<List<Offset>>, color: Color, width: Float, dash: PathEffect? = null) {
    runs.forEach { run ->
        if (run.size == 1) {
            drawCircle(color, 2.5.dp.toPx(), run.single())
        } else {
            val cap = if (dash == null) StrokeCap.Round else StrokeCap.Butt
            drawPath(linePath(run), color, style = Stroke(width, cap = cap, join = StrokeJoin.Round, pathEffect = dash))
        }
    }
}

@Composable
@ReadOnlyComposable
internal fun chartColor(tone: CfTone): Color =
    if (tone == CfTone.Neutral) CofobTheme.colors.textSubtle else toneColor(tone)
