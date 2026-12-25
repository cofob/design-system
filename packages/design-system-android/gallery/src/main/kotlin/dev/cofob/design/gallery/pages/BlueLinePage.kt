package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfBlueLine
import dev.cofob.design.CfHeading
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun BlueLineExample() {
    CfHeading {
        Text("Notes on ")
        CfBlueLine("web design")
    }
}

@Composable
fun BlueLineAnimateExample() {
    CfHeading { CfBlueLine("Projects", animate = true) }
}

@Composable
fun BlueLineRainbowExample() {
    CfHeading { CfBlueLine("Colors", rainbow = true) }
}

val BlueLinePage = Page(
    "BlueLine",
    listOf(
        Example("Basic") { BlueLineExample() },
        Example("Animated") { BlueLineAnimateExample() },
        Example("Rainbow") { BlueLineRainbowExample() },
    ),
)
