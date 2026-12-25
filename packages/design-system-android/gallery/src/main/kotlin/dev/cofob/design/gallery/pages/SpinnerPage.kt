package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfSize
import dev.cofob.design.CfSpinner
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun SpinnerExample() {
    CfSpinner(label = "Loading comments")
}

@Composable
fun SpinnerSizesExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
        CfSize.entries.forEach { CfSpinner(size = it) }
    }
}

@Composable
fun SpinnerTextExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        CfSpinner(Modifier.clearAndSetSemantics {}, size = CfSize.Sm)
        Text("Saving")
    }
}

@Composable
fun SpinnerLoadingExample() {
    var loading by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfButton(onClick = {
            scope.launch {
                loading = true
                delay(2000)
                loading = false
            }
        }) {
            Text("Refresh")
        }
        if (loading) CfSpinner(label = "Loading the total") else Text("Total: 214 notes")
    }
}

val SpinnerPage = Page(
    "Spinner",
    listOf(
        Example("Basic") { SpinnerExample() },
        Example("Sizes") { SpinnerSizesExample() },
        Example("With visible text") { SpinnerTextExample() },
        Example("Loading content") { SpinnerLoadingExample() },
    ),
)
