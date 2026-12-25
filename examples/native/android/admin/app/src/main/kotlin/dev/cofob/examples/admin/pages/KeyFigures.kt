package dev.cofob.examples.admin.pages

import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCard
import dev.cofob.design.CfSparkline
import dev.cofob.design.CfStat
import dev.cofob.design.CfTone
import dev.cofob.design.CfTrend
import dev.cofob.design.CfTrendDirection
import dev.cofob.examples.admin.Format
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.components.Grid
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.components.tone
import dev.cofob.examples.admin.data.Deployment
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.UptimeDay
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.data.sumHours
import dev.cofob.examples.admin.data.total
import dev.cofob.examples.admin.server.DAY
import dev.cofob.examples.admin.server.HOUR
import kotlin.math.abs

private const val MONTH = 30

/** @property better which direction is good. Null if the change is neither good nor bad. */
private class Figure(
    val label: String,
    val value: String,
    val change: Double,
    val better: CfTrendDirection?,
    val history: List<Double>,
    val period: String,
)

/** Part of the time without an interruption. */
private fun availability(services: List<Service>, days: (List<UptimeDay>) -> List<UptimeDay>): Double {
    val minutes = services.sumOf { service -> days(service.uptime).sumOf { it.downtimeMinutes } }
    return 1 - minutes / (MONTH * 24.0 * 60 * services.size.coerceAtLeast(1))
}

private fun ratio(now: Double, before: Double) = if (before == 0.0) now - 1 else now / before - 1

private fun createFigures(services: List<Service>, deployments: List<Deployment>, format: Format): List<Figure> {
    val hours = sumHours(services)
    val today = total(hours.takeLast(24))
    val yesterday = total(hours.takeLast(48).take(24))
    val blocks = hours.takeLast(72).chunked(3).map(::total)
    val end = (hours.lastOrNull()?.time ?: 0) + HOUR
    val deploymentsPerDay = (13 downTo 0).map { day ->
        val last = end - day * DAY
        deployments.count { it.startedAt > last - DAY && it.startedAt <= last }
    }
    val deployed = deploymentsPerDay.takeLast(7).sum()
    val available = availability(services) { it.takeLast(MONTH) }
    val availableBefore = availability(services) { it.dropLast(MONTH).takeLast(MONTH) }
    val downtime = (0 until 90 step 3).map { day -> services.sumOf { service -> service.uptime.drop(day).take(3).sumOf { it.downtimeMinutes } } }
    return listOf(
        Figure(
            "Requests in 24 hours",
            format.compact(today.requests),
            ratio(today.requests.toDouble(), yesterday.requests.toDouble()),
            CfTrendDirection.Up,
            blocks.map { it.requests.toDouble() },
            "in a day",
        ),
        Figure(
            "Error rate in 24 hours",
            format.percent(today.errorRate),
            ratio(today.errorRate, yesterday.errorRate),
            CfTrendDirection.Down,
            blocks.map { it.errorRate },
            "in a day",
        ),
        Figure(
            "Availability in 30 days",
            format.percent(available),
            ratio(available, availableBefore),
            CfTrendDirection.Up,
            downtime.map { -it.toDouble() },
            "in 30 days",
        ),
        Figure(
            "Deployments in 7 days",
            format.number(deployed),
            ratio(deployed.toDouble(), deploymentsPerDay.take(7).sum().toDouble()),
            null,
            deploymentsPerDay.map { it.toDouble() },
            "in 7 days",
        ),
    )
}

private fun Figure.trend(format: Format): CfTrend {
    val direction = if (abs(change) < 0.00005) CfTrendDirection.Flat else if (change > 0) CfTrendDirection.Up else CfTrendDirection.Down
    val tone = when {
        better == null || direction == CfTrendDirection.Flat -> CfTone.Neutral
        direction == better -> CfTone.Success
        else -> CfTone.Danger
    }
    return CfTrend(format.percent(abs(change), if (abs(change) < 0.01) 2 else 0), direction, tone)
}

@Composable
fun KeyFigures(services: List<Service>, deployments: List<Deployment>) {
    val format = LocalFormat.current
    val figures = remember(services, deployments, format) { createFigures(services, deployments, format) }
    // Two or four in a row, because three would leave one figure alone.
    BoxWithConstraints {
        Grid(if (maxWidth >= 960.dp) 200.dp else if (maxWidth >= 480.dp) maxWidth / 2 - 16.dp else maxWidth, items = figures.map { { FigureCard(it, format) } })
    }
}

@Composable
private fun FigureCard(figure: Figure, format: Format) = CfCard(Modifier.fillMaxWidth()) {
    Stack {
        CfStat(figure.label, figure.value, trend = figure.trend(format)) { Text(figure.period) }
        CfSparkline(
            figure.history.map { it.toFloat() },
            "${figure.label}: history",
            Modifier.fillMaxWidth().height(40.dp),
            area = true,
        )
    }
}
