package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfPageLink
import dev.cofob.design.CfPageLinks
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun PageLinksExample() {
    CfPageLinks(previous = CfPageLink("Installation") {}, next = CfPageLink("Backups") {})
}

@Composable
fun PageLinksLabelsExample() {
    CfPageLinks(
        previous = CfPageLink("A quiet fan for the server", "Newer post") {},
        next = CfPageLink("How I replaced a broken disk", "Older post") {},
    )
}

@Composable
fun PageLinksFirstExample() {
    CfPageLinks(next = CfPageLink("Installation") {})
}

val PageLinksPage = Page(
    "PageLinks",
    listOf(
        Example("Basic") { PageLinksExample() },
        Example("Labels") { PageLinksLabelsExample() },
        Example("First page") { PageLinksFirstExample() },
    ),
)
