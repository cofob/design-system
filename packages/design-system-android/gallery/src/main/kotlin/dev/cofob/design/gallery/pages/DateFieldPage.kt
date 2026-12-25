package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfDateField
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label
import java.time.LocalDate

@Composable
fun DateFieldExample() {
    var date by remember { mutableStateOf<LocalDate?>(null) }
    CfDateField(date, { date = it }, label = "Start date", placeholder = "No date", clearable = true)
}

@Composable
fun DateFieldRangeExample() {
    var date by remember { mutableStateOf<LocalDate?>(LocalDate.of(2026, 8, 10)) }
    CfDateField(
        date,
        { date = it },
        label = "Delivery date",
        required = true,
        hint = "From 3 to 28 August 2026.",
        min = LocalDate.of(2026, 8, 3),
        max = LocalDate.of(2026, 8, 28),
    )
}

@Composable
fun DateFieldErrorExample() {
    var date by remember { mutableStateOf<LocalDate?>(LocalDate.of(2030, 1, 1)) }
    CfDateField(date, { date = it }, label = "Date of birth", error = "Enter a date in the past.")
}

@Composable
fun DateFieldSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSize.entries.forEach { size ->
            var date by remember { mutableStateOf<LocalDate?>(null) }
            CfDateField(date, { date = it }, label = size.label, size = size)
        }
    }
}

@Composable
fun DateFieldPairExample() {
    var start by remember { mutableStateOf<LocalDate?>(LocalDate.of(2026, 8, 10)) }
    var end by remember { mutableStateOf<LocalDate?>(LocalDate.of(2026, 8, 14)) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfDateField(
            start,
            { value ->
                start = value
                if (value != null && end?.isBefore(value) == true) end = value
            },
            label = "Check-in",
        )
        CfDateField(end, { end = it }, label = "Check-out", min = start)
    }
}

val DateFieldPage = Page(
    "DateField",
    listOf(
        Example("Basic") { DateFieldExample() },
        Example("Range and hint") { DateFieldRangeExample() },
        Example("With an error") { DateFieldErrorExample() },
        Example("Sizes") { DateFieldSizesExample() },
        Example("Start and end") { DateFieldPairExample() },
    ),
    control = true,
)
