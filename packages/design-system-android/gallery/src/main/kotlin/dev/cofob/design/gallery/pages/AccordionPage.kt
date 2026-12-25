package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAccordion
import dev.cofob.design.CfAccordionItem
import dev.cofob.design.CfKbd
import dev.cofob.design.CfLink
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun AccordionExample() {
    val questions = listOf(
        CfAccordionItem("cost", "Is there a free plan?", "Yes. It includes one project."),
        CfAccordionItem("export", "Can I export my notes?", "Yes, as Markdown or HTML."),
    )
    CfAccordion(questions)
}

@Composable
fun AccordionMultipleExample() {
    val changes = listOf(
        CfAccordionItem("added", "Added", "Search in archived notes."),
        CfAccordionItem("fixed", "Fixed", "Focus order in the editor."),
        CfAccordionItem("removed", "Removed", "The old import page."),
    )
    CfAccordion(changes, initiallyOpen = setOf("added", "fixed"), multiple = true)
}

@Composable
fun AccordionStateExample() {
    val sections = listOf(
        CfAccordionItem("shipping", "Shipping", "Two to four days."),
        CfAccordionItem("returns", "Returns", "Free for 30 days."),
    )
    var open by remember { mutableStateOf(setOf("shipping")) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfAccordion(sections, open, { open = it })
        Text("Open: ${open.joinToString().ifEmpty { "none" }}")
    }
}

@Composable
fun AccordionContentExample() {
    val help = listOf(
        CfAccordionItem("search", "Search") {
            Wrap {
                Text("Press")
                CfKbd("/")
                Text("to search.")
            }
        },
        CfAccordionItem("contact", "Contact") { CfLink("Send a message", onClick = {}) },
    )
    CfAccordion(help, initiallyOpen = setOf("search"))
}

val AccordionPage = Page(
    "Accordion",
    listOf(
        Example("Basic") { AccordionExample() },
        Example("Multiple open items") { AccordionMultipleExample() },
        Example("State") { AccordionStateExample() },
        Example("Other content") { AccordionContentExample() },
    ),
)
