package dev.cofob.design.markdown

import dev.cofob.design.CfRichText
import dev.cofob.design.CfRichTextBlock
import dev.cofob.design.CfRichTextBlockType
import dev.cofob.design.CfRichTextSpan
import org.commonmark.node.BulletList
import org.commonmark.node.Code
import org.commonmark.node.Document
import org.commonmark.node.Emphasis
import org.commonmark.node.FencedCodeBlock
import org.commonmark.node.HardLineBreak
import org.commonmark.node.Heading
import org.commonmark.node.HtmlBlock
import org.commonmark.node.HtmlInline
import org.commonmark.node.IndentedCodeBlock
import org.commonmark.node.Link
import org.commonmark.node.ListBlock
import org.commonmark.node.ListItem
import org.commonmark.node.Node
import org.commonmark.node.OrderedList
import org.commonmark.node.Paragraph
import org.commonmark.node.SoftLineBreak
import org.commonmark.node.StrongEmphasis
import org.commonmark.node.Text
import org.commonmark.parser.Parser
import org.commonmark.renderer.markdown.MarkdownRenderer

private val parser = Parser.builder().build()
private val renderer = MarkdownRenderer.builder().build()

/**
 * Reads [markdown] for a `CfRichTextEditor`. The editor has no quotes, code blocks, tables, images, and nested lists, so only
 * their text stays.
 */
public fun cfRichTextFromMarkdown(markdown: String): CfRichText = CfRichText(
    buildList { parser.parse(markdown).children().forEach { addBlock(it, CfRichTextBlockType.Paragraph) } },
)

/** Markdown of the text. It has no empty paragraphs. */
public fun CfRichText.toMarkdown(): String {
    val document = Document()
    for (block in blocks) {
        val content = when (block.type) {
            CfRichTextBlockType.Heading -> Heading().apply { level = block.level }
            else -> Paragraph()
        }
        when (block.type) {
            CfRichTextBlockType.BulletList -> document.list { BulletList().apply { marker = "-" } }.appendItem(content)
            CfRichTextBlockType.OrderedList -> document.list { OrderedList().apply { markerStartNumber = 1 } }.appendItem(content)
            else -> if (block.spans.any { it.text.isNotBlank() }) document.appendChild(content)
        }
        content.appendSpans(block.spans)
    }
    return renderer.render(document).trimEnd('\n')
}

private inline fun <reified T : ListBlock> Document.list(create: () -> T): T =
    lastChild as? T ?: create().also {
        it.isTight = true
        appendChild(it)
    }

private fun ListBlock.appendItem(content: Node) {
    val item: Node = ListItem()
    item.appendChild(content)
    appendChild(item)
}

/** Formats that several spans have are around all of them, because `**a*b***` is correct and `**a*****b***` is not. */
private fun Node.appendSpans(spans: List<CfRichTextSpan>) {
    var rest = spans.filter { it.text.isNotEmpty() }
    while (rest.isNotEmpty()) {
        val first = rest.first()
        val linked = rest.takeWhile { it.link == first.link }
        val bold = linked.takeWhile { it.bold }
        val italic = linked.takeWhile { it.italic }
        val group = when {
            first.link != null -> linked.also { group -> appendTrimmed(Link(first.link, null), group.map { it.copy(link = null) }) }
            bold.isNotEmpty() && bold.size >= italic.size -> bold.also { group -> appendTrimmed(StrongEmphasis(), group.map { it.copy(bold = false) }) }
            italic.isNotEmpty() -> italic.also { group -> appendTrimmed(Emphasis(), group.map { it.copy(italic = false) }) }
            else -> listOf(first).also { appendChild(if (first.code) Code(first.text) else Text(first.text)) }
        }
        rest = rest.drop(group.size)
    }
}

/** Markdown has no formats that start or end with a space, so the spaces go outside. */
private fun Node.appendTrimmed(outer: Node, spans: List<CfRichTextSpan>) {
    val before = spans.first().takeIf { !it.code }?.text.orEmpty().takeWhile { it == ' ' }
    val inner = spans.toMutableList()
    inner[0] = inner[0].let { it.copy(text = it.text.drop(before.length)) }
    val after = inner.last().takeIf { !it.code }?.text.orEmpty().takeLastWhile { it == ' ' }
    inner[inner.lastIndex] = inner.last().let { it.copy(text = it.text.dropLast(after.length)) }
    if (before.isNotEmpty()) appendChild(Text(before))
    if (inner.any { it.text.isNotEmpty() }) {
        appendChild(outer)
        outer.appendSpans(inner)
    }
    if (after.isNotEmpty()) appendChild(Text(after))
}

private fun Node.children(): Sequence<Node> = generateSequence(firstChild) { it.next }

private fun MutableList<CfRichTextBlock>.addBlock(node: Node, type: CfRichTextBlockType) {
    when (node) {
        is Heading -> add(CfRichTextBlock(node.spans(), CfRichTextBlockType.Heading, node.level))
        is Paragraph -> add(CfRichTextBlock(node.spans(), type))
        is BulletList -> node.children().forEach { addBlock(it, CfRichTextBlockType.BulletList) }
        is OrderedList -> node.children().forEach { addBlock(it, CfRichTextBlockType.OrderedList) }
        is FencedCodeBlock -> addCode(node.literal)
        is IndentedCodeBlock -> addCode(node.literal)
        is HtmlBlock -> add(CfRichTextBlock(listOf(CfRichTextSpan(node.literal)), type))
        else -> node.children().forEach { addBlock(it, type) }
    }
}

private fun MutableList<CfRichTextBlock>.addCode(code: String) {
    code.trimEnd('\n').lines().forEach { add(CfRichTextBlock(listOf(CfRichTextSpan(it, code = true)))) }
}

private fun Node.spans(): List<CfRichTextSpan> = buildList { children().forEach { addSpans(it, CfRichTextSpan("")) } }

private fun MutableList<CfRichTextSpan>.addSpans(node: Node, format: CfRichTextSpan) {
    when (node) {
        is Text -> add(format.copy(text = node.literal))
        is Code -> add(format.copy(text = node.literal, code = true))
        is HtmlInline -> add(format.copy(text = node.literal))
        is SoftLineBreak, is HardLineBreak -> add(format.copy(text = " "))
        else -> {
            val inner = when (node) {
                is StrongEmphasis -> format.copy(bold = true)
                is Emphasis -> format.copy(italic = true)
                is Link -> format.copy(link = node.destination)
                else -> format
            }
            node.children().forEach { addSpans(it, inner) }
        }
    }
}
