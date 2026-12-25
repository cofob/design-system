package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfProgress
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun ProgressExample() {
    CfProgress(0.42f, label = "Storage used")
}

@Composable
fun ProgressValueLabelExample() {
    CfProgress(3f, label = "Uploading images", max = 4f, valueLabel = "3 of 4 files")
}

@Composable
fun ProgressIndeterminateExample() {
    CfProgress(null, label = "Running checks")
}

@Composable
fun ProgressAnimatedExample() {
    CfProgress(0.6f, label = "Restoring the backup", animated = true)
}

@Composable
fun ProgressControlledExample() {
    var step by remember { mutableIntStateOf(1) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfProgress(step.toFloat(), label = "Setup", max = 5f, valueLabel = "Step $step of 5")
        CfButton(onClick = { step = step % 5 + 1 }, size = CfSize.Sm) { Text("Next step") }
    }
}

val ProgressPage = Page(
    "Progress",
    listOf(
        Example("Basic") { ProgressExample() },
        Example("Value label") { ProgressValueLabelExample() },
        Example("Indeterminate") { ProgressIndeterminateExample() },
        Example("Animated") { ProgressAnimatedExample() },
        Example("Controlled") { ProgressControlledExample() },
    ),
)
