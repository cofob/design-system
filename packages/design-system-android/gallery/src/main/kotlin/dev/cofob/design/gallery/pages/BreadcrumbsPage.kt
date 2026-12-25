package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfBreadcrumb
import dev.cofob.design.CfBreadcrumbs
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun BreadcrumbsExample() {
    CfBreadcrumbs(
        listOf(CfBreadcrumb("Home") {}, CfBreadcrumb("Guides") {}, CfBreadcrumb("Keyboard navigation")),
    )
}

@Composable
fun BreadcrumbsLevelsExample() {
    CfBreadcrumbs(listOf(CfBreadcrumb("Files") {}, CfBreadcrumb("Photos")))
}

val BreadcrumbsPage = Page(
    "Breadcrumbs",
    listOf(
        Example("Basic") { BreadcrumbsExample() },
        Example("Two levels") { BreadcrumbsLevelsExample() },
    ),
)
