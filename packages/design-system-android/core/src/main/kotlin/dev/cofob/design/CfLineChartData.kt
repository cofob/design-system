package dev.cofob.design

import android.icu.number.NumberFormatter
import android.text.format.DateFormat
import androidx.compose.foundation.layout.add
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.coerceIn
import java.math.MathContext
import java.time.Instant
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.pow

/** One series with its place in the colors. [slot] is null for a muted series. */
internal class LineChartLine(series: CfLineChartSeries, val slot: Int?) {
    val label = series.label
    val tone = series.tone
    val area = series.area
    val muted = series.muted
    val points = series.points.map { point -> CfLineChartPoint(point.x, point.y?.takeIf { it.isFinite() }) }

    /** The value between two points, or null in a gap. */
    fun valueAt(x: Double): Double? {
        val index = points.binarySearchBy(x) { it.x }
        if (index >= 0) return points[index].y
        val next = points.getOrNull(-index - 1) ?: return null
        val before = points.getOrNull(-index - 2) ?: return null
        val start = before.y ?: return null
        val end = next.y ?: return null
        return clean(start + (x - before.x) / (next.x - before.x) * (end - start))
    }

    /** At most 200 values, which is enough to find the longest text. */
    fun sample(): List<Double?> = points.chunked((points.size / 200).coerceAtLeast(1)) { it.first().y }
}

/** The limits of a chart and the places of its cursor. */
internal class LineChartData(
    series: List<CfLineChartSeries>,
    private val fixedMinY: Double?,
    private val fixedMaxY: Double?,
    val references: List<CfLineChartReference>,
    val step: Double?,
) {
    val lines: List<LineChartLine>
    val minX: Double
    val maxX: Double

    // Values start at zero, unless some are below it.
    private val minY: Double
    private val maxY: Double

    init {
        var slot = 0
        lines = series.map { LineChartLine(it, if (it.muted) null else slot++) }
        val xs = lines.flatMap { line -> line.points.map { it.x } }
        minX = xs.minOrNull() ?: 0.0
        maxX = xs.maxOrNull() ?: 0.0
        val ys = lines.flatMap { line -> line.points.mapNotNull { it.y } } +
            references.filter { it.axis == CfLineChartAxis.Y }.flatMap { listOfNotNull(it.from, it.to) }
        minY = fixedMinY ?: minOf(0.0, ys.minOrNull() ?: 0.0)
        val highest = fixedMaxY ?: maxOf(if (minY < 0) 0.0 else minY, ys.maxOrNull() ?: 0.0)
        maxY = if (highest > minY) highest else minY + 1
    }

    /** The lines with a value at the cursor. */
    val read: List<LineChartLine> = lines.filterNot { it.muted }.ifEmpty { lines }

    /** The places of the cursor. */
    val positions: List<Double> = when {
        lines.all { it.points.isEmpty() } -> emptyList()
        step != null && step > 0 -> {
            val count = floor((maxX - minX) / step + 1e-9).toInt()
            val steps = List(count + 1) { clean(minX + it * step).coerceIn(minX, maxX) }
            if (maxX - steps.last() > step * 1e-6) steps + maxX else steps
        }
        else -> read.flatMap { line -> line.points.map { it.x } }.distinct().sorted()
    }

    fun nearest(x: Double): Int {
        val index = positions.binarySearch(x)
        if (index >= 0) return index
        val next = -index - 1
        return when {
            next == 0 -> 0
            next > positions.lastIndex -> positions.lastIndex
            else -> if (positions[next] - x < x - positions[next - 1]) next else next - 1
        }
    }

    fun positionAt(part: Double): Double = positions[nearest(minX + part * (maxX - minX))]

    /** The vertical axis with at most [count] parts. Its limits are round numbers. */
    fun yScale(count: Int): YScale {
        val step = niceStep((maxY - minY) / count.coerceIn(1, 6))
        val min = if (fixedMinY == null) clean(floor(minY / step + 1e-9) * step) else minY
        val max = if (fixedMaxY == null) clean(ceil(maxY / step - 1e-9) * step) else maxY
        return YScale(min, max, multiples(min, max, step))
    }
}

internal class YScale(val min: Double, val max: Double, val ticks: List<Double>)

/** The texts of the axes and of the values. */
internal class LineChartFormats(
    data: LineChartData,
    xType: CfLineChartXType,
    formatX: ((Double) -> String)?,
    formatY: ((Double) -> String)?,
    private val timeZone: ZoneId,
    private val locale: Locale,
) {
    private val number: (Double) -> String = { NumberFormatter.withLocale(locale).format(clean(it)).toString() }
    private val hour = DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT).withLocale(locale)
    private fun skeleton(fields: String) =
        DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(locale, fields), locale)
    private val day = skeleton("MMMd")
    private val month = skeleton("MMM")
    private val year = skeleton("yyyy")

    val value: (Double) -> String = formatY ?: number
    val position: (Double) -> String = formatX ?: when {
        xType == CfLineChartXType.Number -> number
        data.positions.isNotEmpty() && data.positions.all { local(it).toLocalTime() == LocalTime.MIDNIGHT } -> {
            val date = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale)
            ({ date.format(local(it)) })
        }
        else -> {
            val date = if (data.maxX - data.minX > 300 * DAY) skeleton("yMMMd") else day
            ({ "${date.format(local(it))}, ${hour.format(local(it))}" })
        }
    }

    private fun local(time: Double) = Instant.ofEpochMilli(time.toLong()).atZone(timeZone)

    fun tick(tick: TimeTick): String = when (tick.field) {
        ChronoUnit.MINUTES -> hour
        ChronoUnit.DAYS -> day
        ChronoUnit.MONTHS -> month
        else -> year
    }.format(local(tick.time))
}

/** Places of all parts in pixels. */
internal class LineChartLayout(
    private val data: LineChartData,
    formats: LineChartFormats,
    xType: CfLineChartXType,
    timeZone: ZoneId,
    showLineLabels: Boolean,
    private val width: Float,
    private val plotHeight: Float,
    minAxisWidth: Float,
    axisGap: Float,
    private val measure: (String) -> TextLayoutResult,
) {
    private val letter = measure("0").size
    private val row = letter.height.toFloat()
    private val scale = data.yScale((plotHeight / (row * 2)).toInt())
    val limits: ClosedRange<Double> = scale.min..scale.max
    private val yTexts = scale.ticks.map { it to measure(formats.value(it)) }
    val left: Float = maxOf(minAxisWidth, (yTexts.maxOfOrNull { it.second.size.width } ?: 0) + axisGap)
    private val plotWidth = (width - left).coerceAtLeast(1f)

    /** Line of text above the plot for each reference on the horizontal axis. */
    private val rowEnds = mutableListOf<Float>()

    class Band(val area: Rect, val isBand: Boolean, val text: TextLayoutResult, val textPlace: Offset, val row: Int?)

    private fun partX(x: Double) = if (data.maxX > data.minX) (x - data.minX) / (data.maxX - data.minX) else 0.5
    private fun partY(y: Double) = (scale.max - y) / (scale.max - scale.min)

    // The rows have to be known before the top.
    private val xRows = data.references.map { reference ->
        if (reference.axis == CfLineChartAxis.Y || !isVisible(reference)) return@map null
        val text = measure(reference.label)
        val start = left + partX(minOf(reference.from, reference.to ?: reference.from).coerceAtLeast(data.minX)).toFloat() * plotWidth
        val place = if (start + text.size.width > width) (start - text.size.width).coerceAtLeast(0f) else start
        val free = rowEnds.indexOfFirst { it <= place }
        val index = if (free < 0) rowEnds.size.also { rowEnds += 0f } else free
        rowEnds[index] = place + text.size.width + letter.width
        index to place
    }
    val top: Float = rowEnds.size * row + row / 2
    val bottom: Float = top + plotHeight
    val xTextTop: Float = bottom + row / 2
    val height: Float = xTextTop + row

    fun toX(x: Double): Float = left + partX(x).toFloat() * plotWidth
    fun toY(y: Double): Float = top + partY(y).toFloat() * plotHeight
    val baseline: Float = toY(0.0.coerceIn(scale.min, scale.max))
    val yTicks: List<Pair<Float, TextLayoutResult>> = yTexts.map { (value, text) -> toY(value) to text }

    val runs: List<List<List<Offset>>> = data.lines.map { line ->
        splitRuns(line.points.map { point -> point.y?.let { Offset(toX(point.x), toY(it)) } })
    }

    private fun isVisible(reference: CfLineChartReference): Boolean {
        val start = minOf(reference.from, reference.to ?: reference.from)
        val end = maxOf(reference.from, reference.to ?: reference.from)
        val shown = if (reference.axis == CfLineChartAxis.X) data.minX..data.maxX else limits
        return data.positions.isNotEmpty() && start <= shown.endInclusive && end >= shown.start
    }

    val references: List<Band> = data.references.mapIndexedNotNull { index, reference ->
        if (!isVisible(reference)) return@mapIndexedNotNull null
        val text = measure(reference.label)
        val ends = listOf(reference.from, reference.to ?: reference.from)
        val place = xRows[index]
        if (place != null) {
            val (start, end) = ends.map { toX(it.coerceIn(data.minX, data.maxX)) }.sorted()
            Band(Rect(start, top, end, bottom), reference.to != null, text, Offset(place.second, place.first * row), place.first)
        } else {
            val (start, end) = ends.map { toY(it.coerceIn(scale.min, scale.max)) }.sorted()
            val y = if (start - top < plotHeight / 10) start else start - row
            Band(Rect(left, start, width, end), reference.to != null, text, Offset(width - text.size.width, y), null)
        }
    }

    /** The widest set of round positions whose texts have space. */
    val xTicks: List<Pair<Float, TextLayoutResult>> = run {
        if (data.positions.isEmpty()) return@run emptyList()
        val distance = letter.height * 3f
        val limit = plotWidth / distance + 1.0
        val candidates = if (xType == CfLineChartXType.Time) {
            timeTicks(data.minX, data.maxX, timeZone, limit).map { ticks -> ticks.map { it.time to formats.tick(it) } }
        } else {
            numberTicks(data, limit).map { ticks -> ticks.map { it to formats.position(it) } }
        }
        var best = emptyList<Pair<Float, TextLayoutResult>>()
        for (candidate in candidates) {
            if (candidate.isEmpty()) break
            best = candidate.map { (x, text) ->
                val layout = measure(text)
                val half = layout.size.width / 2f
                val center = toX(x)
                // The first and the last text stay in the chart.
                val start = when {
                    center - half < 0 -> center
                    center + half > width -> center - 2 * half
                    else -> center - half
                }
                start to layout
            }
            if (best.zipWithNext().all { (one, two) -> one.first + one.second.size.width + letter.width <= two.first }) break
            best = best.take(1)
        }
        best
    }

    /** The name is at the highest point of the line, but not at the edge. */
    val lineLabels: List<Triple<Offset, TextLayoutResult, Int>> = buildList {
        if (!showLineLabels) return@buildList
        val boxes = mutableListOf<Rect>()
        data.lines.withIndex().sortedBy { it.value.muted }.forEach { (index, line) ->
            val text = measure(line.label)
            val half = text.size.width / 2f + letter.width / 2
            val best = line.points
                .filter { point -> point.y != null && point.y in limits }
                .map { Offset(toX(it.x), toY(it.y!!)) }
                .filter { it.x - half >= left && it.x + half <= width }
                .minByOrNull { it.y } ?: return@forEach
            val gap = row / 6
            val y = if (best.y - top < row) best.y + gap else best.y - row - gap
            val box = Rect(best.x - half, y, best.x + half, y + row)
            if (boxes.none { it.overlaps(box) }) {
                boxes += box
                add(Triple(Offset(best.x - text.size.width / 2f, y), text, index))
            }
        }
    }
}

private fun numberTicks(data: LineChartData, limit: Double): Sequence<List<Double>> = sequence {
    val range = data.maxX - data.minX
    if (range == 0.0) {
        yield(listOf(data.minX))
        return@sequence
    }
    // A tick between two points, such as week 1.5, would have no meaning.
    val smallest = data.positions.zipWithNext { one, two -> two - one }.minOrNull() ?: 0.0
    var step = niceStep(maxOf(range / limit, if (data.step == null && data.positions.size > 2) smallest else 0.0))
    while (step <= range) {
        yield(multiples(data.minX, data.maxX, step))
        step = niceStep(step * 1.01)
    }
}

/** Removes the errors of binary rounding. */
internal fun clean(value: Double): Double = value.toBigDecimal(MathContext(12)).toDouble()

/** The smallest of 1, 2, 2.5, 5, 10, and so on that is not less than the value. */
internal fun niceStep(value: Double): Double {
    val power = 10.0.pow(floor(log10(value)))
    val factor = listOf(1.0, 2.0, 2.5, 5.0).firstOrNull { it * power >= value * (1 - 1e-9) } ?: 10.0
    return clean(factor * power)
}

internal fun multiples(start: Double, end: Double, step: Double): List<Double> {
    val first = ceil(start / step - 1e-9).toLong()
    val last = floor(end / step + 1e-9).toLong()
    return (first..last).map { clean(it * step) }
}

/** A round time. [field] is the smallest field that its text needs. */
internal class TimeTick(val time: Double, val field: ChronoUnit)

private const val MINUTE = 60_000L
private const val HOUR = 60 * MINUTE
private const val DAY = 24 * HOUR
private val fixedSteps = listOf(1, 2, 5, 10, 15, 30).map { it * MINUTE } + listOf(1, 2, 3, 4, 6, 12).map { it * HOUR } +
    listOf(1, 2, 7, 14).map { it * DAY }
private val monthSteps = listOf(1, 2, 3, 6, 12, 24, 60, 120, 240, 600, 1200)

/**
 * Round times between two times, from the shortest step to the longest. They follow the clock of the time zone, also
 * when it changes to summer time.
 */
internal fun timeTicks(start: Double, end: Double, zone: ZoneId, limit: Double): Sequence<List<TimeTick>> = sequence {
    fun local(time: Double) = Instant.ofEpochMilli(time.toLong()).atZone(zone).toLocalDateTime().toInstant(ZoneOffset.UTC).toEpochMilli()
    fun ticks(locals: List<LocalDateTime>, field: (LocalDateTime) -> ChronoUnit) = locals
        .map { TimeTick(it.atZone(zone).toInstant().toEpochMilli().toDouble(), field(it)) }
        .filter { it.time in start..end }
        .distinctBy { it.time }
    val localStart = local(start)
    val localEnd = local(end)
    for (step in fixedSteps) {
        if ((end - start) / step > limit) continue
        // Weeks start on Monday. The Unix time starts on Thursday.
        val base = if (step % (7 * DAY) == 0L) 4 * DAY else 0
        val first = Math.ceilDiv(localStart - base, step) * step + base
        val locals = (first..localEnd step step).map { LocalDateTime.ofInstant(Instant.ofEpochMilli(it), ZoneOffset.UTC) }
        yield(
            ticks(locals) {
                val isDay = step >= DAY || end - start > DAY && it.toLocalTime() == LocalTime.MIDNIGHT
                if (isDay) ChronoUnit.DAYS else ChronoUnit.MINUTES
            },
        )
    }
    for (step in monthSteps) {
        if ((end - start) / (30.0 * DAY * step) > limit) continue
        val first = Instant.ofEpochMilli(localStart).atZone(ZoneOffset.UTC)
        val month = (first.year * 12L + first.monthValue - 1) / step * step
        val locals = generateSequence(month) { it + step }
            .map { LocalDateTime.of((it / 12).toInt(), (it % 12).toInt() + 1, 1, 0, 0) }
            .takeWhile { it.toInstant(ZoneOffset.UTC).toEpochMilli() <= localEnd }
            .toList()
        yield(ticks(locals) { if (it.monthValue == 1) ChronoUnit.YEARS else ChronoUnit.MONTHS })
    }
}
