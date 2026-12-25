package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfPost
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfSearchResultCard
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SearchResultCardExample() {
    CfSearchResultCard(
        CfPost("How to set up WireGuard", "Install the server, add a client, and check the connection."),
        onClick = {},
        query = "server",
    )
}

@Composable
fun SearchResultCardDetailsExample() {
    CfSearchResultCard(
        CfPost(
            "CSS cascade layers",
            published = "19 July 2026",
            readingTime = "6 min read",
            tags = listOf("css", "layout"),
        ),
        onClick = {},
        query = "css",
    )
}

@Composable
fun SearchResultCardSearchExample() {
    val query = rememberTextFieldState("font")
    val results = listOf("How I test backups", "How to subset a font")
        .filter { it.contains(query.text.trim(), ignoreCase = true) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSearchField(query, label = "Search")
        for (title in results) CfSearchResultCard(CfPost(title), onClick = {}, query = query.text.toString())
    }
}

val SearchResultCardPage = Page(
    "SearchResultCard",
    listOf(
        Example("Basic") { SearchResultCardExample() },
        Example("Dates and tags") { SearchResultCardDetailsExample() },
        Example("With a search field") { SearchResultCardSearchExample() },
    ),
)
