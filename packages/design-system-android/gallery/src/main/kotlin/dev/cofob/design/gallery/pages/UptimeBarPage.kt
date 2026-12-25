package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfTone
import dev.cofob.design.CfUptimeBar
import dev.cofob.design.CfUptimePeriod
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

@Composable
fun UptimeBarExample() {
    val names = listOf("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
    val week = names.map { day ->
        when (day) {
            "Wednesday" -> CfUptimePeriod(day, "Degraded", CfTone.Warning)
            "Friday" -> CfUptimePeriod(day, "Down", CfTone.Danger)
            else -> CfUptimePeriod(day, "Operational", CfTone.Success)
        }
    }
    CfUptimeBar("API", week)
}

@Composable
fun UptimeBarDaysExample() {
    val date = DateTimeFormatter.ofLocalizedDate(FormatStyle.LONG)
    val days = List(90) { index ->
        val day = date.format(LocalDate.of(2026, 9, 1).plusDays(index.toLong()))
        when (index) {
            0 -> CfUptimePeriod(day, "No data")
            41 -> CfUptimePeriod(day, "Degraded", CfTone.Warning, "slow responses for 25 minutes")
            72 -> CfUptimePeriod(day, "Down", CfTone.Danger, "14 minutes")
            else -> CfUptimePeriod(day, "Operational", CfTone.Success)
        }
    }
    CfUptimeBar("Website", days, valueLabel = "99.97%")
}

@Composable
fun UptimeBarSummaryExample() {
    val hours = listOf(
        CfUptimePeriod("09:00", "Operational", CfTone.Success),
        CfUptimePeriod("10:00", "Operational", CfTone.Success),
        CfUptimePeriod("11:00", "Maintenance", CfTone.Info),
        CfUptimePeriod("12:00", "Operational", CfTone.Success),
    )
    CfUptimeBar("Database", hours, summary = "One hour of maintenance today")
}

val UptimeBarPage = Page(
    "UptimeBar",
    listOf(
        Example("Basic") { UptimeBarExample() },
        Example("90 days") { UptimeBarDaysExample() },
        Example("Summary") { UptimeBarSummaryExample() },
    ),
)
