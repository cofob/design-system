package dev.cofob.design.gallery

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfDisclosure
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfLink
import dev.cofob.design.CfProse
import dev.cofob.design.CfProseSize
import dev.cofob.design.CofobTheme

/** The parts under the name of the component. */
@Composable
fun ComponentPage(docs: Docs, component: Docs.Component, open: (String) -> Unit) {
    Introduction(component, open)
    pages.find { it.title == component.page }?.let { page ->
        Section("Examples") {
            PageContent(page) { example ->
                component.examples.find { it.title == example.title }?.let { described ->
                    CfDisclosure("Code", divided = false) {
                        Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
                            described.code.forEach { DocsCode(it) }
                        }
                    }
                }
            }
        }
    }
    component.api?.let { Section("API") { DocsCode(it) } }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space6)) {
        CfLink("Page on the site", "${docs.site}/components/${component.slug}/")
        component.source?.let { CfLink("Source code of the examples", it) }
    }
}

@Composable
private fun Introduction(component: Docs.Component, open: (String) -> Unit) {
    val state = component.state
    CfProse(size = CfProseSize.Full) {
        Paragraph(docsText(component.description, open))
        when (state.state) {
            Docs.Progress.Done -> {}
            Docs.Progress.Planned -> Paragraph(strong("Not in the package yet."))
            Docs.Progress.None -> {
                Paragraph(docsText(state.reason, open, strong("Not available on Android. ")))
                return@CfProse
            }
        }
        if (component.use.isNotEmpty()) Paragraph(docsText(component.use, open))
        if (component.instead.isNotEmpty()) {
            Paragraph("Instead, use:")
            BulletList {
                component.instead.forEach { other ->
                    val link = listOf(Docs.Span(other.component, component = other.component), Docs.Span(" for "))
                    Item(docsText(link + other.content, open))
                }
            }
        }
        if (state.note.isNotEmpty()) Paragraph(docsText(state.note, open))
        val names = state.names.filter { it != component.name }
        if (names.isNotEmpty()) {
            val spans = names.flatMapIndexed { index, name ->
                listOfNotNull(Docs.Span(", ").takeIf { index > 0 }, Docs.Span(name, code = true))
            }
            val place = if (component.api == null) "Compose" else "the package"
            Paragraph(docsText(spans, open, AnnotatedString("Name in $place: ")))
        }
    }
}

/** A title with its content. */
@Composable
fun Section(title: String, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
        CfHeading(title, size = CfHeadingSize.Md)
        content()
    }
}

/**
 * The examples of a page. The stored pictures show only this part.
 *
 * @param below content under an example.
 */
@Composable
fun PageContent(page: Page, below: @Composable (Example) -> Unit = {}) {
    val metrics = CofobTheme.metrics
    Column(verticalArrangement = Arrangement.spacedBy(metrics.space6)) {
        page.examples.forEach { example ->
            Column(verticalArrangement = Arrangement.spacedBy(metrics.space2)) {
                Text(
                    example.title,
                    Modifier.semantics { heading() },
                    style = MaterialTheme.typography.titleMediumEmphasized,
                )
                Column(
                    Modifier
                        .fillMaxWidth()
                        .border(1.dp, CofobTheme.colors.border, RoundedCornerShape(metrics.radiusLg))
                        .padding(metrics.space4),
                    content = { example.content() },
                )
                below(example)
            }
        }
    }
}
