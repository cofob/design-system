package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Sample

@Composable
fun StackExample() {
    Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
        Sample("Draft the note", Modifier.fillMaxWidth())
        Sample("Check the links", Modifier.fillMaxWidth())
        Sample("Publish", Modifier.fillMaxWidth())
    }
}

@Composable
fun StackGapExample() {
    val metrics = CofobTheme.metrics
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        listOf(metrics.space1, metrics.space2, metrics.space4, metrics.space8).forEach { gap ->
            Column(verticalArrangement = Arrangement.spacedBy(gap)) {
                Sample("$gap")
                Sample("$gap")
            }
        }
    }
}

@Composable
fun StackAlignExample() {
    val gap = Arrangement.spacedBy(CofobTheme.metrics.space2)
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        Column(verticalArrangement = gap, horizontalAlignment = Alignment.Start) {
            Sample("Start")
            Sample("1")
        }
        Column(verticalArrangement = gap, horizontalAlignment = Alignment.CenterHorizontally) {
            Sample("Center")
            Sample("1")
        }
        Column(verticalArrangement = gap, horizontalAlignment = Alignment.End) {
            Sample("End")
            Sample("1")
        }
    }
}

val StackPage = Page(
    "Stack",
    listOf(
        Example("Basic") { StackExample() },
        Example("Gap") { StackGapExample() },
        Example("Alignment") { StackAlignExample() },
    ),
)
