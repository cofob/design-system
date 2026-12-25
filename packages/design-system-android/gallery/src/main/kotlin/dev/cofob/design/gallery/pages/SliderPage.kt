package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.cofob.design.CfSlider
import dev.cofob.design.CfSliderLayout
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SliderExample() {
    var volume by remember { mutableFloatStateOf(40f) }
    CfSlider(volume, { volume = it }, label = "Volume")
}

@Composable
fun SliderRangeExample() {
    var quality by remember { mutableFloatStateOf(80f) }
    CfSlider(
        quality,
        { quality = it },
        label = "Image quality",
        valueRange = 10f..100f,
        step = 10f,
        formatValue = { "${it.toInt()}%" },
        hint = "A lower quality makes smaller files.",
    )
}

@Composable
fun SliderStateExample() {
    var size by remember { mutableFloatStateOf(16f) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSlider(size, { size = it }, label = "Font size", valueRange = 12f..24f)
        Text("Field notes", fontSize = size.sp)
    }
}

@Composable
fun SliderHiddenValueExample() {
    var balance by remember { mutableFloatStateOf(0f) }
    CfSlider(balance, { balance = it }, label = "Balance", valueRange = -1f..1f, step = 0.1f, showValue = false)
}

@Composable
fun SliderInlineExample() {
    var opacity by remember { mutableFloatStateOf(80f) }
    CfSlider(opacity, { opacity = it }, label = "Opacity", layout = CfSliderLayout.Inline)
}

@Composable
fun SliderDisabledExample() {
    CfSlider(60f, {}, label = "Brightness", enabled = false)
}

@Composable
fun SliderCommitExample() {
    var brightness by remember { mutableFloatStateOf(30f) }
    var saved by remember { mutableFloatStateOf(30f) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfSlider(brightness, { brightness = it }, label = "Screen brightness", onValueCommit = { saved = it })
        Text("Saved: ${saved.toInt()}")
    }
}

val SliderPage = Page(
    "Slider",
    listOf(
        Example("Basic") { SliderExample() },
        Example("Range and format") { SliderRangeExample() },
        Example("State") { SliderStateExample() },
        Example("Without the value") { SliderHiddenValueExample() },
        Example("In one line") { SliderInlineExample() },
        Example("Disabled") { SliderDisabledExample() },
        Example("End of a change") { SliderCommitExample() },
    ),
    control = true,
)
