package dev.cofob.design.gallery.pages

import android.icu.number.NumberFormatter
import android.icu.number.NumberFormatter.UnitWidth
import android.icu.util.MeasureUnit
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfLineChart
import dev.cofob.design.CfLineChartAxis
import dev.cofob.design.CfLineChartCursorMode
import dev.cofob.design.CfLineChartPoint
import dev.cofob.design.CfLineChartReference
import dev.cofob.design.CfLineChartSeries
import dev.cofob.design.CfLineChartXType
import dev.cofob.design.CfSlider
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.roundToInt

/** Values at every second hour of 3 December. */
private fun hours(vararg values: Int?) = values.mapIndexed { index, y ->
    CfLineChartPoint(Instant.parse("2026-12-03T00:00:00Z").plusSeconds(index * 7200L), y?.toDouble())
}

private fun weeks(vararg values: Int) = values.mapIndexed { index, y -> CfLineChartPoint(index + 1.0, y.toDouble()) }

private fun unit(unit: MeasureUnit): (Double) -> String {
    val format = NumberFormatter.withLocale(Locale.ENGLISH).unit(unit).unitWidth(UnitWidth.SHORT)
    return { format.format(it).toString() }
}

@Composable
fun LineChartExample() {
    val temperature = listOf(19, 31, 45, 58, 69, 79, 88, 95, 99).mapIndexed { index, y ->
        CfLineChartPoint(index * 5.0, y.toDouble())
    }
    CfLineChart(listOf(CfLineChartSeries("Kettle", temperature)), label = "Water temperature", xLabel = "Minutes")
}

@Composable
fun LineChartTimeExample() {
    val temperature = hours(-2, -3, -3, -4, -2, 1, 4, 5, 3, 1, 0, -1)
    val berlin = ZoneId.of("Europe/Berlin")
    val clock = DateTimeFormatter.ofPattern("HH:mm").withZone(berlin)
    CfLineChart(
        listOf(CfLineChartSeries("Berlin", temperature)),
        label = "Temperature on 3 December",
        xType = CfLineChartXType.Time,
        timeZone = berlin,
        locale = Locale.UK,
        formatX = { clock.format(Instant.ofEpochMilli(it.toLong())) },
        formatY = unit(MeasureUnit.CELSIUS),
    )
}

@Composable
fun LineChartSeriesExample() {
    val series = listOf(
        CfLineChartSeries("Search", weeks(420, 460, 455, 510, 560, 540, 610, 650)),
        CfLineChartSeries("Links", weeks(310, 300, 340, 330, 350, 390, 380, 400)),
        CfLineChartSeries("Feed", weeks(120, 150, 140, 180, 170, 210, 220, 260)),
        CfLineChartSeries("Newsletter", weeks(60, 40, 220, 70, 50, 240, 60, 45)),
    )
    CfLineChart(series, label = "Visits by source", xLabel = "Week")
}

@Composable
fun LineChartAreaExample() {
    val errors = hours(2, 1, 0, 0, 3, 8, 21, 34, 12, 5, 3, 2)
    CfLineChart(
        listOf(CfLineChartSeries("Failed requests", errors, tone = CfTone.Danger, area = true)),
        label = "Errors",
        xType = CfLineChartXType.Time,
        timeZone = ZoneOffset.UTC,
    )
}

@Composable
fun LineChartReferencesExample() {
    val references = listOf(
        CfLineChartReference("Deployment", Instant.parse("2026-12-03T09:30:00Z")),
        CfLineChartReference("Maintenance", Instant.parse("2026-12-03T14:00:00Z"), Instant.parse("2026-12-03T17:00:00Z")),
        CfLineChartReference("Limit 400 ms", 400.0, axis = CfLineChartAxis.Y),
    )
    CfLineChart(
        listOf(CfLineChartSeries("API", hours(182, 175, 170, 178, 240, 310, 420, 365, 290, 230, 205, 190))),
        label = "Response time",
        xType = CfLineChartXType.Time,
        timeZone = ZoneOffset.UTC,
        formatY = unit(MeasureUnit.MILLISECOND),
        references = references,
    )
}

@Composable
fun LineChartLineLabelsExample() {
    val evening = Instant.parse("2026-12-03T16:00:00Z")
    fun altitude(vararg values: Int) = values.mapIndexed { index, y ->
        CfLineChartPoint(evening.plusSeconds(index * 3600L), y.toDouble())
    }
    val series = listOf(
        CfLineChartSeries("Jupiter", altitude(-12, 3, 18, 31, 42, 51, 56, 58, 56, 51, 42, 31, 18)),
        CfLineChartSeries("Saturn", altitude(28, 31, 32, 31, 28, 23, 16, 8, -1, -10, -18, -27, -34), muted = true),
        CfLineChartSeries("Mars", altitude(-44, -34, -23, -11, 1, 13, 24, 33, 40, 45, 46, 45, 40), muted = true),
    )
    val dark = CfLineChartReference("Dark", Instant.parse("2026-12-03T18:00:00Z"), Instant.parse("2026-12-04T04:30:00Z"))
    CfLineChart(
        series,
        label = "Altitude of the planets",
        xType = CfLineChartXType.Time,
        timeZone = ZoneOffset.UTC,
        minY = 0.0,
        maxY = 80.0,
        formatY = { "${it.roundToInt()}°" },
        showLineLabels = true,
        references = listOf(dark),
    )
}

@Composable
fun LineChartGapsExample() {
    val level = hours(62, 64, 63, null, null, null, 58, 57, 55, null, 52, 51)
    CfLineChart(
        listOf(CfLineChartSeries("Bridge", level)),
        label = "Water level",
        xType = CfLineChartXType.Time,
        timeZone = ZoneOffset.UTC,
        minY = 40.0,
        emptyLabel = "No measurement",
        formatY = unit(MeasureUnit.CENTIMETER),
    )
}

@Composable
fun LineChartSharedCursorExample() {
    val start = Instant.parse("2026-12-02T00:00:00Z")
    val times = List(48) { start.plusSeconds(it * 3600L) }
    val requests = times.mapIndexed { hour, time ->
        CfLineChartPoint(time, 800 + 1400 * (1 - cos(hour * PI / 12)) + 90 * (hour % 5))
    }
    val errors = times.mapIndexed { hour, time ->
        CfLineChartPoint(time, if (hour == 34) 0.9 else 0.1 + hour % 4 / 10.0)
    }
    var cursor by remember { mutableStateOf<Double?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfLineChart(
            listOf(CfLineChartSeries("Requests", requests, area = true)),
            label = "Requests by hour",
            cursor = cursor,
            onCursorChange = { cursor = it },
            xType = CfLineChartXType.Time,
            timeZone = ZoneOffset.UTC,
            formatY = { "${it.roundToInt()}" },
            minAxisWidth = 48.dp,
        )
        CfLineChart(
            listOf(CfLineChartSeries("Error rate", errors, tone = CfTone.Danger)),
            label = "Errors by hour",
            cursor = cursor,
            onCursorChange = { cursor = it },
            xType = CfLineChartXType.Time,
            timeZone = ZoneOffset.UTC,
            formatY = { "%.1f%%".format(it) },
            plotHeight = 80.dp,
            minAxisWidth = 48.dp,
        )
    }
}

@Composable
fun LineChartPressExample() {
    fun points(peak: Int, end: Double) = List(81) { index ->
        val x = index / 20.0
        CfLineChartPoint(x, 30 + 15 * x + peak * exp(-(x - 1.4).pow(2) * 4) + if (x > end) (x - end) * 300 else 0.0)
    }
    val series = remember {
        listOf(
            CfLineChartSeries("Brown", points(20, 3.8)),
            CfLineChartSeries("Red", points(0, 3.7), muted = true),
            CfLineChartSeries("Blue", points(32, 3.9), muted = true),
        )
    }
    var travel by remember { mutableDoubleStateOf(1.4) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfLineChart(
            series,
            label = "Force of a switch",
            cursor = travel,
            onCursorChange = { travel = it ?: 0.0 },
            labelHidden = true,
            yLabel = "Force",
            xLabel = "Travel",
            references = remember { listOf(CfLineChartReference("Registers at 1.9 mm", 1.9)) },
            maxY = 100.0,
            formatX = { "%.1f mm".format(it) },
            formatY = { "${it.roundToInt()} gf" },
            step = 0.1,
            cursorMode = CfLineChartCursorMode.Press,
        )
        CfSlider(
            travel.toFloat(),
            { travel = it.toDouble() },
            label = "Travel",
            valueRange = 0f..4f,
            step = 0.1f,
            formatValue = { "%.1f mm".format(it) },
        )
    }
}

val LineChartPage = Page(
    "LineChart",
    listOf(
        Example("Basic") { LineChartExample() },
        Example("Time axis") { LineChartTimeExample() },
        Example("Several series") { LineChartSeriesExample() },
        Example("Area and tone") { LineChartAreaExample() },
        Example("References") { LineChartReferencesExample() },
        Example("Names at the lines") { LineChartLineLabelsExample() },
        Example("Gaps") { LineChartGapsExample() },
        Example("Shared cursor") { LineChartSharedCursorExample() },
        Example("Cursor by press") { LineChartPressExample() },
    ),
)
