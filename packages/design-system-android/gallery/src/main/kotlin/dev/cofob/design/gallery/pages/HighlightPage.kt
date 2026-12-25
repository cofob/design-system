package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfHighlight
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun HighlightExample() {
    CfHighlight("Back up the database before you move the backup server.", query = "back")
}

@Composable
fun HighlightSearchExample() {
    val query = rememberTextFieldState("log")
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTextField(query, label = "Find in the text")
        CfHighlight(
            "The relay writes its log to standard output. Set a log level to get fewer lines.",
            query.text.toString(),
        )
    }
}

@Composable
fun HighlightCaseSensitiveExample() {
    CfHighlight("IT works, and it is fast.", query = "IT", caseSensitive = true)
}

val HighlightPage = Page(
    "Highlight",
    listOf(
        Example("Basic") { HighlightExample() },
        Example("With a search field") { HighlightSearchExample() },
        Example("Case-sensitive") { HighlightCaseSensitiveExample() },
    ),
)
