package dev.cofob.examples.admin.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfLineChart
import dev.cofob.design.CfLineChartPoint
import dev.cofob.design.CfLineChartSeries
import dev.cofob.design.CfLineChartXType
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.data.Hour
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.data.total
import java.time.Instant

private val ranges = listOf(CfOption(24, "24 hours"), CfOption(72, "3 days"), CfOption(168, "7 days"))
private val views = listOf(CfOption(false, "Chart"), CfOption(true, "Table"))

/** Requests and error rate for each hour, as a chart or a table. */
@Composable
fun TrafficChart(hours: List<Hour>) {
    val format = LocalFormat.current
    var range by rememberSaveable { mutableIntStateOf(24) }
    var table by rememberSaveable { mutableStateOf(false) }
    val visible = hours.takeLast(range)
    val sum = total(visible)
    Stack {
        FlowRow(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Arrangement.spacedBy(CofobTheme.metrics.space2)) {
            CfSegmentedControl(ranges, range, { range = it }, "Time range", labelHidden = true, size = CfSize.Sm)
            CfSegmentedControl(views, table, { table = it }, "View", labelHidden = true, size = CfSize.Sm)
        }
        MutedText("${format.number(sum.requests)} requests, ${format.percent(sum.errorRate)} errors")
        if (table) TrafficTable(visible.asReversed()) else key(range) { TrafficPlot(visible) }
    }
}

/** Two plots with one cursor: requests and error rate. */
@Composable
private fun TrafficPlot(hours: List<Hour>) {
    val format = LocalFormat.current
    var cursor by remember { mutableStateOf<Double?>(null) }
    val requests = hours.map { CfLineChartPoint(Instant.ofEpochMilli(it.time), it.requests.toDouble()) }
    val errors = hours.map { CfLineChartPoint(Instant.ofEpochMilli(it.time), it.errorRate) }

    @Composable
    fun Plot(label: String, series: CfLineChartSeries, height: Dp, formatY: ((Double) -> String)? = null, maxY: Double? = null) = CfLineChart(
        listOf(series),
        cursor,
        { cursor = it },
        label,
        labelHidden = true,
        xType = CfLineChartXType.Time,
        formatY = formatY,
        maxY = maxY,
        timeZone = format.zone,
        locale = format.locale,
        plotHeight = height,
        // The two plots need the same space for the texts of the axis.
        minAxisWidth = 64.dp,
    )
    Plot("Requests by hour", CfLineChartSeries("Requests", requests, area = true), 176.dp)
    // Without the limit, a chart of very few errors looks like a chart of many.
    val fewErrors = hours.all { it.errorRate < 0.01 }
    Plot(
        "Error rate by hour",
        CfLineChartSeries("Error rate", errors, CfTone.Danger),
        64.dp,
        { format.percent(it) },
        if (fewErrors) 0.01 else null,
    )
}

@Composable
private fun TrafficTable(hours: List<Hour>) {
    val format = LocalFormat.current
    CfTable(
        hours,
        listOf(
            CfTableColumn("Hour") { Text("${format.date(it.time)}, ${format.time(it.time)}") },
            CfTableColumn("Requests", numeric = true) { Text(format.number(it.requests)) },
            CfTableColumn("Errors", numeric = true) { Text(format.number(it.errors)) },
            CfTableColumn("Error rate", numeric = true) { Text(format.percent(it.errorRate)) },
        ),
        "Requests by hour",
        Modifier.heightIn(max = 352.dp),
        minWidth = 384.dp,
        striped = false,
        mutedHeader = true,
    )
}
