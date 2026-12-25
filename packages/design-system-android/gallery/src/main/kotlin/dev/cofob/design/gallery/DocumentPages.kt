package dev.cofob.design.gallery

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import dev.cofob.design.CfCode
import dev.cofob.design.CfLink
import dev.cofob.design.CfProse
import dev.cofob.design.CfProseColumn
import dev.cofob.design.CfProseSize
import dev.cofob.design.CfSwatch
import dev.cofob.design.CofobTheme
import java.util.Locale

/** The pages that are not for one component. */
enum class Document { Start, Installation, Rules, Foundations, Accessibility, Examples }

/** There is no page Examples while there are no example apps. */
val Docs.documents: List<Document> get() = Document.entries.filter { it != Document.Examples || examples.isNotEmpty() }

@Composable
fun DocumentPage(docs: Docs, document: Document, open: (String) -> Unit) = when (document) {
    Document.Start -> StartPage(docs, open)
    Document.Installation -> DocsBlocks(docs.installation, open)
    Document.Rules -> DocsBlocks(docs.rules, open)
    Document.Foundations -> FoundationsPage(docs.foundations)
    Document.Accessibility -> DocsBlocks(docs.accessibility, open)
    Document.Examples -> docs.examples.forEach { app ->
        Section(app.title) {
            Text(app.description)
            CfLink("Source code", app.url)
        }
    }
}

@Composable
private fun StartPage(docs: Docs, open: (String) -> Unit) {
    Text(docsText(docs.description, open))
    docs.groups.forEach { group -> ComponentLinks(group.title, group.components.filter { it.available }, open) }
    ComponentLinks("Not available on Android", docs.components.filterNot { it.available }, open)
}

@Composable
private fun ComponentLinks(title: String, components: List<Docs.Component>, open: (String) -> Unit) {
    if (components.isEmpty()) return
    val metrics = CofobTheme.metrics
    Section(title) {
        // The space between the links makes them large enough for a finger.
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(metrics.space5),
            verticalArrangement = Arrangement.spacedBy(metrics.space6),
        ) {
            components.forEach { CfLink(it.name, onClick = { open(it.name) }) }
        }
    }
}

@Composable
private fun FoundationsPage(foundations: Docs.Foundations) {
    val colors = CofobTheme.colors.toMap()
    // On a phone, there is no space for a third column.
    val narrow = LocalWindowInfo.current.containerDpSize.width < 600.dp
    foundations.colors.forEach { group ->
        val hasUse = !narrow && group.tokens.any { it.use.isNotEmpty() }
        TokenTable(
            group,
            listOfNotNull(
                CfProseColumn("Value") { token -> colors[token.name]?.let { CfSwatch(listOf(it), hex(it)) } },
                if (hasUse) CfProseColumn("Use") { token -> Text(token.use) } else null,
            ),
            useBelowName = narrow,
        )
    }
    val metrics = CofobTheme.metrics
    val fonts = metrics.fontSizes()
    val factors = metrics.factors()
    val lengths = metrics.lengths()
    foundations.sizes.forEach { group ->
        TokenTable(
            group,
            listOf(
                CfProseColumn("Value") { token ->
                    val font = fonts[token.name]?.run { setOf(small, large).joinToString("–") { number(it.value) } + " sp" }
                    val length = lengths[token.name]?.let { "${number(it.value)} dp" }
                    Text(font ?: length ?: number(factors.getValue(token.name)))
                },
                CfProseColumn("Example") { token ->
                    fonts[token.name]?.let { Text("Ag", fontSize = it.large, lineHeight = 1.2.em) }
                    factors[token.name]?.let { Text("First line\nSecond line", lineHeight = it.em) }
                    lengths[token.name]?.let { length ->
                        if (token.name.startsWith("radius")) {
                            Spacer(Modifier.size(40.dp).background(CofobTheme.colors.accent, RoundedCornerShape(length)))
                        } else {
                            Spacer(Modifier.height(8.dp).width(length).background(CofobTheme.colors.accent))
                        }
                    }
                },
            ),
        )
    }
}

@Composable
private fun TokenTable(group: Docs.TokenGroup, columns: List<CfProseColumn<Docs.Token>>, useBelowName: Boolean = false) {
    val name = CfProseColumn<Docs.Token>("Token") { token ->
        Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space1)) {
            CfCode(token.name)
            if (useBelowName && token.use.isNotEmpty()) Text(token.use, color = CofobTheme.colors.textMuted)
        }
    }
    Section(group.title) {
        CfProse(size = CfProseSize.Full) {
            Table(group.tokens, listOf(name) + columns)
        }
    }
}

/** As in CSS, with the alpha channel at the end if the color has one. */
fun hex(color: Color): String {
    val argb = color.toArgb()
    val rgb = "#%06x".format(Locale.ROOT, argb and 0xFFFFFF)
    return if (color.alpha == 1f) rgb else rgb + "%02x".format(Locale.ROOT, argb ushr 24)
}

private fun number(value: Float) = "$value".removeSuffix(".0")
