package dev.cofob.design.markdown

import org.commonmark.ext.autolink.AutolinkExtension
import org.commonmark.ext.footnotes.FootnoteDefinition
import org.commonmark.ext.footnotes.FootnoteReference
import org.commonmark.ext.footnotes.FootnotesExtension
import org.commonmark.ext.gfm.strikethrough.StrikethroughExtension
import org.commonmark.ext.gfm.tables.TablesExtension
import org.commonmark.ext.task.list.items.TaskListItemsExtension
import org.commonmark.node.Code
import org.commonmark.node.HardLineBreak
import org.commonmark.node.Heading
import org.commonmark.node.Node
import org.commonmark.node.SoftLineBreak
import org.commonmark.node.Text
import org.commonmark.parser.Parser

/** Parsed text with the IDs of its headings and the numbers of its footnotes. */
internal class MarkdownText(source: String, features: CfMarkdownFeatures) {
    val root: Node = parser(features).parse(source)
    val headings: Map<Heading, CfMarkdownHeading>

    /** Used footnotes in the order of the text. */
    val footnotes: List<FootnoteDefinition>

    init {
        val ids = mutableSetOf<String>()
        val found = LinkedHashMap<Heading, CfMarkdownHeading>()
        val definitions = mutableMapOf<String, FootnoteDefinition>()
        val references = LinkedHashSet<String>()
        root.walk { node ->
            when (node) {
                is Heading -> {
                    val text = node.plainText().replace(Regex("\\s+"), " ").trim()
                    val slug = slug(text)
                    val id = generateSequence(0) { it + 1 }.map { if (it == 0) slug else "$slug-$it" }.first(ids::add)
                    found[node] = CfMarkdownHeading(id, node.level, text)
                }
                is FootnoteDefinition -> definitions.putIfAbsent(node.label, node)
                is FootnoteReference -> references += node.label
            }
        }
        headings = found
        footnotes = references.mapNotNull { definitions[it] }
    }

    fun footnoteNumber(label: String): Int? =
        footnotes.indexOfFirst { it.label == label }.takeIf { it >= 0 }?.plus(1)
}

private fun slug(text: String): String =
    text.lowercase().replace(Regex("[^\\p{L}\\p{M}\\p{N}\\p{Pc}\\s-]"), "").replace(Regex("\\s+"), "-").ifEmpty { "section" }

private fun parser(features: CfMarkdownFeatures): Parser {
    val extensions = listOfNotNull(
        TablesExtension.create().takeIf { features.tables },
        TaskListItemsExtension.create().takeIf { features.taskLists },
        StrikethroughExtension.create().takeIf { features.strikethrough },
        AutolinkExtension.create().takeIf { features.autolinks },
        FootnotesExtension.create().takeIf { features.footnotes },
    )
    return Parser.builder().extensions(extensions).maxOpenBlockParsers(MAX_DEPTH).build()
}

/** A text with more levels would overflow the stack. */
private const val MAX_DEPTH = 60

internal val Node.children: Sequence<Node> get() = generateSequence(firstChild) { it.next }

/** Without recursion, because the inline elements have no limit for their depth. */
internal fun Node.walk(visit: (Node) -> Unit) {
    val open = ArrayDeque<Node>()
    open += this
    while (open.isNotEmpty()) {
        val node = open.removeLast()
        visit(node)
        open += node.children.toList().asReversed()
    }
}

internal fun Node.plainText(): String = buildString {
    this@plainText.walk {
        when (it) {
            is Text -> append(it.literal)
            is Code -> append(it.literal)
            is SoftLineBreak, is HardLineBreak -> append(' ')
        }
    }
}
