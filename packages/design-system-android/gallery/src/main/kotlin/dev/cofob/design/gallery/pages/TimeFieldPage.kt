package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfSize
import dev.cofob.design.CfTimeField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label
import java.time.LocalTime

@Composable
fun TimeFieldExample() {
    var time by remember { mutableStateOf<LocalTime?>(null) }
    CfTimeField(time, { time = it }, label = "Start time")
}

@Composable
fun TimeFieldRangeExample() {
    var time by remember { mutableStateOf<LocalTime?>(LocalTime.of(9, 30)) }
    CfTimeField(
        time,
        { time = it },
        label = "Appointment",
        hint = "From 9:00 to 17:00, every 15 minutes.",
        min = LocalTime.of(9, 0),
        max = LocalTime.of(17, 0),
        step = 15,
    )
}

@Composable
fun TimeFieldErrorExample() {
    var time by remember { mutableStateOf<LocalTime?>(LocalTime.of(7, 0)) }
    CfTimeField(time, { time = it }, label = "Closing time", error = "Enter a time after 8:00.")
}

@Composable
fun TimeFieldSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSize.entries.forEach { size ->
            var time by remember { mutableStateOf<LocalTime?>(null) }
            CfTimeField(time, { time = it }, label = size.label, size = size)
        }
    }
}

@Composable
fun TimeFieldStateExample() {
    var time by remember { mutableStateOf<LocalTime?>(LocalTime.of(18, 0)) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfTimeField(time, { time = it }, label = "Reminder", clearable = true)
        Text(time?.let { "Every day at $it" } ?: "No reminder")
    }
}

val TimeFieldPage = Page(
    "TimeField",
    listOf(
        Example("Basic") { TimeFieldExample() },
        Example("Range and step") { TimeFieldRangeExample() },
        Example("With an error") { TimeFieldErrorExample() },
        Example("Sizes") { TimeFieldSizesExample() },
        Example("State") { TimeFieldStateExample() },
    ),
    control = true,
)
