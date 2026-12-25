package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfMeter
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun MeterExample() {
    CfMeter(62f, label = "Memory")
}

@Composable
fun MeterThresholdsExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        listOf("Backups" to 120, "Media" to 390, "Database" to 470).forEach { (name, used) ->
            CfMeter(
                used.toFloat(),
                label = name,
                max = 500f,
                low = 350f,
                high = 450f,
                optimum = 0f,
                valueLabel = "$used of 500 GB",
            )
        }
    }
}

@Composable
fun MeterNoMarksExample() {
    CfMeter(64f, label = "Cache", low = 70f, high = 90f, optimum = 0f, showThresholds = false)
}

@Composable
fun MeterRangeExample() {
    CfMeter(21f, label = "Room temperature", min = 10f, max = 30f, valueLabel = "21 °C")
}

@Composable
fun MeterBarOnlyExample() {
    CfMeter(80f, Modifier.semantics { contentDescription = "Battery" }, showValue = false)
}

val MeterPage = Page(
    "Meter",
    listOf(
        Example("Basic") { MeterExample() },
        Example("Thresholds") { MeterThresholdsExample() },
        Example("Without marks") { MeterNoMarksExample() },
        Example("Range") { MeterRangeExample() },
        Example("Bar only") { MeterBarOnlyExample() },
    ),
)
