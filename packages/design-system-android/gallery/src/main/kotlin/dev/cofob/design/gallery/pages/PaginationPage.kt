package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfPagination
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun PaginationExample() {
    var page by remember { mutableIntStateOf(2) }
    CfPagination(page, totalPages = 3, onPageChange = { page = it })
}

@Composable
fun PaginationStateExample() {
    var page by remember { mutableIntStateOf(1) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text("Page $page of 3")
        CfPagination(page, totalPages = 3, onPageChange = { page = it })
    }
}

@Composable
fun PaginationManyPagesExample() {
    var page by remember { mutableIntStateOf(10) }
    CfPagination(page, totalPages = 20, onPageChange = { page = it }, siblingCount = 2)
}

@Composable
fun PaginationLabelsExample() {
    var page by remember { mutableIntStateOf(1) }
    CfPagination(
        page,
        totalPages = 3,
        onPageChange = { page = it },
        pageLabel = { "${2027 - it}" },
        pageDescription = "Year",
    )
}

@Composable
fun PaginationTranslationExample() {
    var page by remember { mutableIntStateOf(2) }
    CfPagination(
        page,
        totalPages = 3,
        onPageChange = { page = it },
        previousLabel = "Zurück",
        nextLabel = "Weiter",
        pageDescription = "Seite",
    )
}

val PaginationPage = Page(
    "Pagination",
    listOf(
        Example("Basic") { PaginationExample() },
        Example("State") { PaginationStateExample() },
        Example("Many pages") { PaginationManyPagesExample() },
        Example("Page labels") { PaginationLabelsExample() },
        Example("Translation") { PaginationTranslationExample() },
    ),
)
