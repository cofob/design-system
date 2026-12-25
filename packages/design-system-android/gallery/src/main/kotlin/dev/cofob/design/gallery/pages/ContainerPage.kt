package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfContainer
import dev.cofob.design.CfContainerSize
import dev.cofob.design.CfHeading
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Sample

@Composable
fun ContainerExample() {
    CfContainer {
        CfHeading("Projects")
        Text("Open source tools and libraries.")
    }
}

@Composable
fun ContainerSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfContainerSize.entries.forEach { CfContainer(size = it) { Sample(it.name, Modifier.fillMaxWidth()) } }
    }
}

val ContainerPage = Page(
    "Container",
    listOf(
        Example("Basic") { ContainerExample() },
        Example("Sizes") { ContainerSizesExample() },
    ),
)
