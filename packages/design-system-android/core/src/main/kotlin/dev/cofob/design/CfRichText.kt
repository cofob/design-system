package dev.cofob.design

import androidx.compose.runtime.Immutable
import androidx.compose.ui.text.Paragraph

public enum class CfRichTextBlockType { Paragraph, Heading, BulletList, OrderedList }

/** A part of a block with the same formats. */
@Immutable
public data class CfRichTextSpan(
    val text: String,
    val bold: Boolean = false,
    val italic: Boolean = false,
    val code: Boolean = false,
    val link: String? = null,
)

/**
 * One line of a [CfRichText]. Each item of a list is a block.
 *
 * @param level of a heading, from 1 to 6.
 */
@Immutable
public data class CfRichTextBlock(
    val spans: List<CfRichTextSpan>,
    val type: CfRichTextBlockType = CfRichTextBlockType.Paragraph,
    val level: Int = 2,
)

/** Text with formats, the value of a [CfRichTextEditor]. The module `markdown` converts it from and to Markdown. */
@Immutable
public data class CfRichText(val blocks: List<CfRichTextBlock> = emptyList()) {
    /** Each line of [text] is a paragraph. */
    public constructor(text: String) : this(text.lines().map { CfRichTextBlock(listOf(CfRichTextSpan(it))) })

    /** The text without formats. */
    val text: String get() = blocks.joinToString("\n") { block -> block.spans.joinToString("") { it.text } }

    public fun toHtml(): String = buildString {
        var list: String? = null
        for (block in blocks) {
            val tag = when (block.type) {
                CfRichTextBlockType.BulletList -> "ul"
                CfRichTextBlockType.OrderedList -> "ol"
                else -> null
            }
            if (tag != list) {
                list?.let { append("</$it>") }
                tag?.let { append("<$it>") }
                list = tag
            }
            val element = when (block.type) {
                CfRichTextBlockType.Paragraph -> "p"
                CfRichTextBlockType.Heading -> "h${block.level}"
                else -> "li"
            }
            append("<$element>")
            block.spans.forEach { append(it.toHtml()) }
            append("</$element>")
        }
        list?.let { append("</$it>") }
    }
}

private fun CfRichTextSpan.toHtml(): String {
    var html = escapeHtml(text)
    if (code) html = "<code>$html</code>"
    if (italic) html = "<em>$html</em>"
    if (bold) html = "<strong>$html</strong>"
    return if (link == null) html else "<a href=\"${escapeHtml(link)}\">$html</a>"
}

private fun escapeHtml(text: String) =
    text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;")
