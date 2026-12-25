package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfKbd
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun EmptyStateExample() {
    CfEmptyState("No comments", description = "Comments on your notes appear here.")
}

@Composable
fun EmptyStateIconExample() {
    CfEmptyState(
        "No posts",
        description = "Posts are private until you publish them.",
        icon = { Icon(Icons.FileText, contentDescription = null) },
        action = { CfButton(onClick = {}, size = CfSize.Sm) { Text("Create a post") } },
    )
}

@Composable
fun EmptyStateContentExample() {
    CfEmptyState("No notes") {
        Wrap {
            Text("Press")
            CfKbd("N")
            Text("to create a note.")
        }
    }
}

private val notes = listOf("Reading list", "Release plan", "Travel")

@Composable
fun EmptyStateSearchExample() {
    val query = rememberTextFieldState("Invoice")
    val results = notes.filter { it.contains(query.text, ignoreCase = true) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTextField(query, label = "Search notes")
        results.forEach { Text(it) }
        if (results.isEmpty()) {
            CfEmptyState(
                "No results",
                description = "No note contains “${query.text}”.",
                action = {
                    CfButton(onClick = { query.clearText() }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) {
                        Text("Clear search")
                    }
                },
            )
        }
    }
}

val EmptyStatePage = Page(
    "EmptyState",
    listOf(
        Example("Basic") { EmptyStateExample() },
        Example("Icon and action") { EmptyStateIconExample() },
        Example("Additional content") { EmptyStateContentExample() },
        Example("No search results") { EmptyStateSearchExample() },
    ),
)
