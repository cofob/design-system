package dev.cofob.design

import androidx.compose.foundation.layout.add
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.substring
import java.util.Locale

/** Formats of one character. */
internal data class CharStyle(val bold: Boolean = false, val italic: Boolean = false, val code: Boolean = false, val link: String? = null) {
    fun has(format: CfRichTextFormat) = when (format) {
        CfRichTextFormat.Bold -> bold
        CfRichTextFormat.Italic -> italic
        CfRichTextFormat.Code -> code
    }

    fun with(format: CfRichTextFormat, on: Boolean) = when (format) {
        CfRichTextFormat.Bold -> copy(bold = on)
        CfRichTextFormat.Italic -> copy(italic = on)
        CfRichTextFormat.Code -> copy(code = on)
    }
}

internal data class LineStyle(val type: CfRichTextBlockType = CfRichTextBlockType.Paragraph, val level: Int = 2) {
    val isList get() = type == CfRichTextBlockType.BulletList || type == CfRichTextBlockType.OrderedList
}

/** The text of an editor with one style for each character and for each line. It does not change. */
internal data class RichTextDocument(val text: String, val chars: List<CharStyle>, val lines: List<LineStyle>) {
    init {
        require(chars.size == text.length && lines.size == text.count { it == '\n' } + 1)
    }

    fun lineAt(index: Int): Int = (0 until index).count { text[it] == '\n' }

    fun lineStart(index: Int): Int = text.lastIndexOf('\n', index - 1) + 1

    private fun lineEnd(index: Int): Int = text.indexOf('\n', index).let { if (it < 0) text.length else it }

    fun isEmptyLine(index: Int): Boolean = lineStart(index) == lineEnd(index)

    /** Style of the text that the user writes at [index]. A link does not become longer at its end. */
    fun styleBefore(index: Int): CharStyle {
        if (index == lineStart(index)) return CharStyle()
        val before = chars[index - 1]
        val link = before.link.takeIf { index < text.length && chars[index].link == it }
        return before.copy(link = link)
    }

    fun replace(start: Int, end: Int, inserted: RichTextDocument): RichTextDocument {
        val first = lineAt(start)
        val last = lineAt(end)
        val atStart = start == lineStart(start)
        // The part of the first line before the change keeps its style. Without such a part, the text after it does.
        val rest = if (atStart && end < lineEnd(end)) lines[last] else lines[first]
        val middle = when {
            inserted.lines.size == 1 -> listOf(if (atStart && inserted.text.isEmpty()) rest else lines[first])
            else -> listOf(if (atStart) inserted.lines.first() else lines[first]) + inserted.lines.subList(1, inserted.lines.size - 1) +
                if (end < lineEnd(end)) rest else inserted.lines.last()
        }
        return RichTextDocument(
            text.replaceRange(start, end, inserted.text),
            chars.subList(0, start) + inserted.chars + chars.subList(end, chars.size),
            lines.subList(0, first) + middle + lines.subList(last + 1, lines.size),
        )
    }

    /** Replaces a part with the text that the user wrote. */
    fun type(start: Int, end: Int, inserted: String, style: CharStyle): RichTextDocument {
        // A new line after a heading is a paragraph, and a new line in a list is the next item.
        val line = lines[lineAt(start)]
        val next = if (line.isList) line else LineStyle()
        val count = inserted.count { it == '\n' }
        return replace(start, end, RichTextDocument(inserted, List(inserted.length) { style }, List(count + 1) { next }))
    }

    fun withStyle(start: Int, end: Int, change: (CharStyle) -> CharStyle): RichTextDocument =
        copy(chars = chars.mapIndexed { index, style -> if (index in start until end) change(style) else style })

    /** Changes the lines from [first] to [last]. */
    fun withLines(first: Int, last: Int, style: LineStyle): RichTextDocument =
        copy(lines = lines.mapIndexed { index, line -> if (index in first..last) style else line })

    /** Calls [action] for each part of [start] to [end] with the same style. */
    inline fun forEachRun(start: Int, end: Int, action: (start: Int, end: Int, style: CharStyle) -> Unit) {
        var from = start
        while (from < end) {
            var to = from + 1
            while (to < end && chars[to] == chars[from]) to++
            action(from, to, chars[from])
            from = to
        }
    }

    inline fun forEachLine(action: (start: Int, end: Int, style: LineStyle) -> Unit) {
        var start = 0
        lines.forEach { line ->
            val end = lineEnd(start)
            action(start, end, line)
            start = end + 1
        }
    }

    fun toRichText(): CfRichText = CfRichText(
        buildList {
            forEachLine { start, end, line ->
                val spans = buildList {
                    forEachRun(start, end) { from, to, style ->
                        add(CfRichTextSpan(text.substring(from, to), style.bold, style.italic, style.code, style.link))
                    }
                }
                add(CfRichTextBlock(spans, line.type, line.level))
            }
        },
    )
}

/** Links with other schemes than [linkProtocols] become text. */
internal fun CfRichText.toDocument(linkProtocols: Set<String>): RichTextDocument {
    val text = StringBuilder()
    val chars = mutableListOf<CharStyle>()
    blocks.forEachIndexed { index, block ->
        if (index > 0) {
            text.append('\n')
            chars += CharStyle()
        }
        for (span in block.spans) {
            // A line is always one block.
            text.append(span.text.replace('\n', ' '))
            val link = span.link?.takeIf { isAllowedLink(it, linkProtocols) }
            val style = CharStyle(span.bold, span.italic, span.code, link)
            repeat(span.text.length) { chars += style }
        }
    }
    val lines = blocks.map { LineStyle(it.type, if (it.type == CfRichTextBlockType.Heading) it.level.coerceIn(1, 6) else 2) }
    return RichTextDocument(text.toString(), chars, lines.ifEmpty { listOf(LineStyle()) })
}

/** An address of a page, or an absolute address with one of the [protocols]. */
internal fun isAllowedLink(url: String, protocols: Set<String>): Boolean {
    if (url.isBlank() || url.any { it.isWhitespace() || it.isISOControl() }) return false
    val scheme = url.substringBefore(':', "")
    if (scheme.isEmpty() || scheme.any { it in "/?#" }) return ':' !in url || scheme.isNotEmpty()
    return scheme.lowercase(Locale.ROOT) in protocols
}

/** What changed between two texts. */
internal class TextChange(val start: Int, val end: Int, val inserted: String)

/** @param cursor end of the selection in [after]. The change ends there, if several places are possible. */
internal fun textChange(before: String, after: String, cursor: Int): TextChange {
    val shorter = minOf(before.length, after.length)
    var suffix = 0
    val maxSuffix = minOf(shorter, after.length - cursor)
    while (suffix < maxSuffix && before[before.length - 1 - suffix] == after[after.length - 1 - suffix]) suffix++
    var prefix = 0
    while (prefix < shorter - suffix && before[prefix] == after[prefix]) prefix++
    return TextChange(prefix, before.length - suffix, after.substring(prefix, after.length - suffix))
}
