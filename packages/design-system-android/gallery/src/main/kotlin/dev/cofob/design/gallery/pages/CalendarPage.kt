package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import java.time.Month
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCalendar
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.util.Locale

@Composable
fun CalendarExample() {
    var date by remember { mutableStateOf(LocalDate.of(2026, 7, 14)) }
    CfCalendar(date, { date = it })
}

@Composable
fun CalendarContentExample() {
    val times = mapOf(2 to "3 h 20 min", 9 to "5 h 05 min", 14 to "1 h 45 min", 21 to "4 h 10 min")
    CfCalendar(
        value = null,
        onValueChange = {},
        initialMonth = YearMonth.of(2026, 7),
        today = LocalDate.of(2026, 7, 15),
        renderDay = { date ->
            times[date.dayOfMonth]?.takeIf { date.month == Month.JULY }?.let { time -> { Text(time) } }
        },
    )
}

@Composable
fun CalendarLimitsExample() {
    var date by remember { mutableStateOf<LocalDate?>(null) }
    CfCalendar(
        date,
        { date = it },
        min = LocalDate.of(2026, 7, 6),
        max = LocalDate.of(2026, 8, 14),
        today = LocalDate.of(2026, 7, 6),
        isDateDisabled = { it.dayOfWeek >= DayOfWeek.SATURDAY },
    )
}

@Composable
fun CalendarControlledExample() {
    val today = LocalDate.of(2026, 7, 14)
    var date by remember { mutableStateOf(today) }
    var month by remember { mutableStateOf(YearMonth.from(today)) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfCalendar(date, { date = it }, month, { month = it })
        Text("Day $date, month $month")
        CfButton(
            onClick = {
                date = today
                month = YearMonth.from(today)
            },
        ) { Text("Show 14 July") }
    }
}

@Composable
fun CalendarLocaleExample() {
    CfCalendar(null, {}, initialMonth = YearMonth.of(2026, 7), locale = Locale.forLanguageTag("pt-BR"))
}

val CalendarPage = Page(
    "Calendar",
    listOf(
        Example("Basic") { CalendarExample() },
        Example("Content of days") { CalendarContentExample() },
        Example("Limits and disabled days") { CalendarLimitsExample() },
        Example("Controlled") { CalendarControlledExample() },
        Example("Locale") { CalendarLocaleExample() },
    ),
)
