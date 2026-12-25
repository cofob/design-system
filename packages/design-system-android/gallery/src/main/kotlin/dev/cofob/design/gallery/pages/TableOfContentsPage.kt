package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.Paragraph
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfProse
import dev.cofob.design.CfTableOfContents
import dev.cofob.design.CfTableOfContentsItem
import dev.cofob.design.cfSection
import dev.cofob.design.cfSections
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.rememberCfSectionState
import kotlinx.coroutines.launch

@Composable
fun TableOfContentsExample() {
    val sections = rememberCfSectionState(rememberScrollState())
    TwoColumns(
        { CfTableOfContents(listOf(CfTableOfContentsItem("install", "Install"), CfTableOfContentsItem("configure", "Configure")), sections) },
    ) {
        CfProse(Modifier.cfSections(sections)) {
            Heading("Install", Modifier.cfSection(sections, "install"), level = 3)
            Paragraph("Add the package.")
            Heading("Configure", Modifier.cfSection(sections, "configure"), level = 3)
            Paragraph("Set the theme.")
        }
    }
}

@Composable
fun TableOfContentsNestedExample() {
    val sections = rememberCfSectionState(rememberScrollState())
    val items = listOf(
        CfTableOfContentsItem(
            "theme",
            "Theme",
            listOf(CfTableOfContentsItem("colors", "Colors"), CfTableOfContentsItem("dark-mode", "Dark mode")),
        ),
        CfTableOfContentsItem("release", "Release"),
    )
    TwoColumns({ CfTableOfContents(items, sections, label = "Contents") }) {
        CfProse(Modifier.cfSections(sections)) {
            Heading("Theme", Modifier.cfSection(sections, "theme"), level = 3)
            Heading("Colors", Modifier.cfSection(sections, "colors"), level = 4)
            Paragraph("Use the color tokens.")
            Heading("Dark mode", Modifier.cfSection(sections, "dark-mode"), level = 4)
            Paragraph("It follows the system.")
            Heading("Release", Modifier.cfSection(sections, "release"), level = 3)
            Paragraph("Build and publish.")
        }
    }
}

@Composable
fun TableOfContentsInitialExample() {
    val sections = rememberCfSectionState(rememberScrollState(), initialActiveId = "summary")
    val items = listOf(CfTableOfContentsItem("summary", "Summary"), CfTableOfContentsItem("results", "Results"))
    TwoColumns({ CfTableOfContents(items, sections, label = "Report") }) {
        CfProse(Modifier.cfSections(sections)) {
            Heading("Summary", Modifier.cfSection(sections, "summary"), level = 3)
            Paragraph("Pages load faster.")
            Heading("Results", Modifier.cfSection(sections, "results"), level = 3)
            Paragraph("The median is 0.8 s.")
        }
    }
}

@Composable
fun TableOfContentsScrollAreaExample() {
    val scroll = rememberScrollState()
    val sections = rememberCfSectionState(scroll)
    val scope = rememberCoroutineScope()
    val items = listOf(
        CfTableOfContentsItem("delivery", "Delivery"),
        CfTableOfContentsItem("returns", "Returns"),
        CfTableOfContentsItem("warranty", "Warranty"),
    )
    TwoColumns(
        {
            CfTableOfContents(items, sections.activeId, { scope.launch { sections.scrollTo(it) } }, label = "Terms")
            Text("Section: ${sections.activeId ?: "none"}", Modifier.padding(top = 8.dp))
        },
    ) {
        CfProse(Modifier.height(192.dp).verticalScroll(scroll).cfSections(sections)) {
            Heading("Delivery", Modifier.cfSection(sections, "delivery"), level = 3)
            Paragraph("Orders leave the next day.")
            Heading("Returns", Modifier.cfSection(sections, "returns"), level = 3)
            Paragraph("You have 30 days.")
            Heading("Warranty", Modifier.cfSection(sections, "warranty"), level = 3)
            Paragraph("It lasts two years.")
        }
    }
}

@Composable
private fun TwoColumns(start: @Composable () -> Unit, end: @Composable () -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        Column(Modifier.weight(1f)) { start() }
        Box(Modifier.weight(1f)) { end() }
    }
}

val TableOfContentsPage = Page(
    "TableOfContents",
    listOf(
        Example("Basic") { TableOfContentsExample() },
        Example("Subsections and title") { TableOfContentsNestedExample() },
        Example("Initial section") { TableOfContentsInitialExample() },
        Example("Controlled, in a scroll area") { TableOfContentsScrollAreaExample() },
    ),
)
