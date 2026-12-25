package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfStatusBar
import dev.cofob.design.CfStatusIndicator
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun StatusBarExample() {
    CfStatusBar {
        Text("Page 3 of 12")
        Text("1,840 words")
    }
}

@Composable
fun StatusBarEndExample() {
    CfStatusBar(end = { Text("Line 24") }) {
        CfStatusIndicator("Saved", tone = CfTone.Success)
        Text("Markdown")
        Text("UTF-8")
        Text("2 spaces")
    }
}

val StatusBarPage = Page(
    "StatusBar",
    listOf(
        Example("Basic") { StatusBarExample() },
        Example("Items at the end") { StatusBarEndExample() },
    ),
)
