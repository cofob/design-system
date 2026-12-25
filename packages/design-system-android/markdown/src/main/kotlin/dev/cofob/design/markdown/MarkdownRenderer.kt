package dev.cofob.design.markdown

import android.net.Uri
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.material3.Divider
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.BaselineShift
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import dev.cofob.design.CfCodeBlock
import dev.cofob.design.CfCodeHighlighter
import dev.cofob.design.CfCopyLabels
import dev.cofob.design.CfProseListScope
import dev.cofob.design.CfProseScope
import dev.cofob.design.CfSectionState
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfSection
import org.commonmark.ext.footnotes.FootnoteReference
import org.commonmark.ext.gfm.strikethrough.Strikethrough
import org.commonmark.ext.gfm.tables.TableBlock
import org.commonmark.ext.gfm.tables.TableCell
import org.commonmark.ext.task.list.items.TaskListItemMarker
import org.commonmark.node.BlockQuote
import org.commonmark.node.BulletList
import org.commonmark.node.Code
import org.commonmark.node.Emphasis
import org.commonmark.node.FencedCodeBlock
import org.commonmark.node.HardLineBreak
import org.commonmark.node.Heading
import org.commonmark.node.HtmlBlock
import org.commonmark.node.HtmlInline
import org.commonmark.node.Image
import org.commonmark.node.IndentedCodeBlock
import org.commonmark.node.Link
import org.commonmark.node.Node
import org.commonmark.node.OrderedList
import org.commonmark.node.Paragraph
import org.commonmark.node.SoftLineBreak
import org.commonmark.node.StrongEmphasis
import org.commonmark.node.ThematicBreak

internal class InlineStyles(val link: TextLinkStyles, val code: SpanStyle, val backLabel: String)

/** Renders the nodes of a [MarkdownText] with the elements of a [CfProseScope]. */
internal class MarkdownRenderer(
    private val text: MarkdownText,
    private val headingOffset: Int,
    private val breaks: Boolean,
    private val images: Boolean,
    private val html: CfMarkdownHtml,
    private val highlight: CfCodeHighlighter?,
    private val copyable: Boolean,
    private val showLanguage: Boolean,
    private val copyLabels: CfCopyLabels,
    private val components: CfMarkdownComponents,
    private val linkProtocols: List<String>,
    private val imageProtocols: List<String>,
    private val transformLinkUrl: (String) -> String?,
    private val transformImageUrl: (String) -> String?,
    private val sections: CfSectionState?,
    private val styles: InlineStyles,
    private val onLink: ((String) -> Unit)?,
    private val onSection: (String) -> Unit,
    private val onTarget: (String) -> Unit,
    private val target: (String) -> BringIntoViewRequester,
) {
    @Composable
    fun CfProseScope.Blocks(parent: Node) {
        for (node in parent.children) Block(node)
    }

    @Composable
    private fun CfProseScope.Block(node: Node) {
        when (node) {
            is Paragraph -> TextWithImages(node)
            is Heading -> {
                val id = text.headings[node]?.id
                val section = if (sections != null && id != null) Modifier.cfSection(sections, id) else Modifier
                Heading(inline(node), section, (node.level + headingOffset).coerceIn(1, 6))
            }
            is BulletList -> BulletList { Items(node) }
            is OrderedList -> NumberedList(start = node.markerStartNumber ?: 1) { Items(node) }
            is BlockQuote -> {
                val quote = components.quote
                if (quote == null) Quote { Blocks(node) } else quote { Column { this@Block.Blocks(node) } }
            }
            is FencedCodeBlock -> {
                val info = node.info.orEmpty().trim()
                val language = info.substringBefore(' ').ifEmpty { null }
                CodeBlock(CfMarkdownCode(node.literal.removeSuffix("\n"), language, info.substringAfter(' ', "").ifEmpty { null }))
            }
            is IndentedCodeBlock -> CodeBlock(CfMarkdownCode(node.literal.removeSuffix("\n"), null, null))
            is ThematicBreak -> Divider()
            is TableBlock -> Table(node)
            is HtmlBlock -> if (html == CfMarkdownHtml.Escape) Paragraph(node.literal.trim())
        }
    }

    @Composable
    private fun CfProseListScope.Items(list: Node) {
        for (item in list.children) {
            val task = item.firstChild as? TaskListItemMarker
            Item(checked = task?.isChecked) { Blocks(item) }
        }
    }

    @Composable
    private fun CodeBlock(code: CfMarkdownCode) {
        val own = components.code
        if (own != null) return own(code)
        val meta = parseCodeMeta(code.meta)
        CfCodeBlock(
            code.code,
            language = code.language,
            title = meta.title,
            showLanguage = showLanguage && meta.title == null,
            highlightLines = meta.highlightLines,
            copyable = copyable,
            copyLabels = copyLabels,
            highlight = highlight,
        )
    }

    @Composable
    private fun Table(table: TableBlock) {
        val rows = table.children.flatMap { it.children }.map { it.children.filterIsInstance<TableCell>().toList() }.toList()
        val header = rows.firstOrNull() ?: return
        val columns = header.mapIndexed { index, title ->
            CfTableColumn<List<TableCell>>(title.plainText(), numeric = title.alignment == TableCell.Alignment.RIGHT) { row ->
                val center = title.alignment == TableCell.Alignment.CENTER
                row.getOrNull(index)?.let {
                    Text(inline(it), if (center) Modifier.fillMaxWidth() else Modifier, textAlign = if (center) TextAlign.Center else null)
                }
            }
        }
        CfTable(rows.drop(1), columns, stringResource(R.string.cf_markdown_table), minWidth = 96.dp * columns.size)
    }

    /** An image divides the text, because it has its own size. */
    @Composable
    private fun CfProseScope.TextWithImages(paragraph: Node) {
        val parts = mutableListOf<List<Node>>(emptyList())
        for (node in paragraph.children) {
            if (imageOf(node) != null) parts += listOf(listOf(node), emptyList()) else parts[parts.lastIndex] += node
        }
        for (part in parts) {
            val image = part.singleOrNull()?.let(::imageOf)
            if (image != null) {
                components.image?.invoke(image)
            } else {
                val content = inline(part)
                val note = part.firstNotNullOfOrNull { (it as? FootnoteReference)?.label }
                val place = if (note == null) Modifier else Modifier.bringIntoViewRequester(target("to-$note"))
                if (content.isNotBlank()) Paragraph(content, place)
            }
        }
    }

    private fun imageOf(node: Node): CfMarkdownImage? {
        if (node !is Image || !images || components.image == null) return null
        val url = transformImageUrl(node.destination)?.takeIf { isAllowedUrl(it, imageProtocols) } ?: return null
        return CfMarkdownImage(url, node.plainText(), node.title)
    }

    @Composable
    fun CfProseScope.Footnotes() {
        if (text.footnotes.isEmpty()) return
        val title = stringResource(R.string.cf_markdown_footnotes)
        Divider()
        ProvideTextStyle(CfTypography.textSm.merge(CofobTheme.colors.textMuted)) {
            NumberedList(Modifier.semantics { contentDescription = title }) {
                for (note in text.footnotes) {
                    Item(Modifier.bringIntoViewRequester(target(note.label))) {
                        val last = note.lastChild
                        for (node in note.children) {
                            if (node === last && node is Paragraph) {
                                Paragraph(inline(node) + AnnotatedString(" ") + backLink(note.label))
                            } else {
                                Block(node)
                            }
                        }
                    }
                }
            }
        }
    }

    private fun backLink(label: String) = buildAnnotatedString {
        withLink(LinkAnnotation.Clickable(styles.backLabel, styles.link) { onTarget("to-$label") }) { append("↩") }
    }

    /** All paragraphs in one line of text. */
    fun inlineText(): AnnotatedString {
        val nodes = mutableListOf<Node>()
        text.root.walk { if (it is Paragraph || it is Heading) nodes += it }
        return nodes.map(::inline).reduceOrNull { all, next -> all + AnnotatedString(" ") + next } ?: AnnotatedString("")
    }

    private fun inline(parent: Node): AnnotatedString = inline(parent.children.toList())

    private fun inline(nodes: List<Node>): AnnotatedString = buildAnnotatedString { for (node in nodes) add(node, 0) }

    private fun AnnotatedString.Builder.add(node: Node, depth: Int) {
        val children = {
            if (depth > MAX_INLINE_DEPTH) append(node.plainText()) else for (child in node.children) add(child, depth + 1)
        }
        when (node) {
            is org.commonmark.node.Text -> append(node.literal)
            is Code -> withStyle(styles.code) { append(node.literal) }
            is Emphasis -> withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { children() }
            is StrongEmphasis -> withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { children() }
            is Strikethrough -> withStyle(SpanStyle(textDecoration = TextDecoration.LineThrough)) { children() }
            is SoftLineBreak -> append(if (breaks) "\n" else " ")
            is HardLineBreak -> append("\n")
            is HtmlInline -> if (html == CfMarkdownHtml.Escape) append(node.literal)
            is Image -> append(node.plainText())
            is Link -> {
                val link = linkOf(node.destination)
                if (link == null) children() else withLink(link) { children() }
            }
            is FootnoteReference -> text.footnoteNumber(node.label)?.let { number ->
                val style = SpanStyle(fontSize = 0.75.em, baselineShift = BaselineShift.Superscript)
                withLink(LinkAnnotation.Clickable(node.label, styles.link) { onTarget(node.label) }) {
                    withStyle(style) { append(number.toString()) }
                }
            }
            else -> children()
        }
    }

    private fun linkOf(destination: String): LinkAnnotation? {
        val url = transformLinkUrl(destination)?.takeIf { isAllowedUrl(it, linkProtocols) } ?: return null
        if (url.startsWith("#") && sections != null) {
            return LinkAnnotation.Clickable(url, styles.link) { onSection(Uri.decode(url.drop(1))) }
        }
        if (onLink != null) return LinkAnnotation.Clickable(url, styles.link) { onLink.invoke(url) }
        return if (urlProtocol(url) == null) null else LinkAnnotation.Url(url, styles.link)
    }

    private companion object {
        const val MAX_INLINE_DEPTH = 100
    }
}
