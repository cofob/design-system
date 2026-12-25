package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SearchFieldExample() {
    CfSearchField(rememberTextFieldState(), label = "Search")
}

@Composable
fun SearchFieldPlaceholderExample() {
    CfSearchField(
        rememberTextFieldState("Mira"),
        label = "Search orders",
        placeholder = "Number or customer",
        clearLabel = "Clear order search",
        hint = "Press Escape to clear.",
    )
}

@Composable
fun SearchFieldErrorExample() {
    CfSearchField(rememberTextFieldState("status:"), label = "Search logs", error = "Enter a value after the colon.")
}

@Composable
fun SearchFieldSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSearchField(rememberTextFieldState(), label = "Small", size = CfSize.Sm)
        CfSearchField(rememberTextFieldState(), label = "Medium", size = CfSize.Md)
        CfSearchField(rememberTextFieldState(), label = "Large", size = CfSize.Lg)
    }
}

@Composable
fun SearchFieldFilterExample() {
    val query = rememberTextFieldState()
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfSearchField(query, label = "Filter cities")
        listOf("Belgrade", "Berlin", "Lisbon")
            .filter { it.contains(query.text, ignoreCase = true) }
            .forEach { Text(it) }
    }
}

@Composable
fun SearchFieldSubmitExample() {
    var query by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfSearchField(rememberTextFieldState(), label = "Search documents", onSearch = { query = it })
        Text(if (query.isEmpty()) "Press Enter to search." else "Results for $query")
    }
}

val SearchFieldPage = Page(
    "SearchField",
    listOf(
        Example("Basic") { SearchFieldExample() },
        Example("Placeholder and clear button") { SearchFieldPlaceholderExample() },
        Example("With an error") { SearchFieldErrorExample() },
        Example("Sizes") { SearchFieldSizesExample() },
        Example("Filter a list") { SearchFieldFilterExample() },
        Example("Search on Enter") { SearchFieldSubmitExample() },
    ),
    control = true,
)
