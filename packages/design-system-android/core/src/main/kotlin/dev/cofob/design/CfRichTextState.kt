package dev.cofob.design

import android.os.SystemClock
import androidx.compose.foundation.layout.add
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.substring
import androidx.compose.ui.text.withStyle

/** A format of a part of the text. */
public enum class CfRichTextFormat { Bold, Italic, Code }

private val LINK_PROTOCOLS = setOf("http", "https", "mailto", "tel")
private const val HISTORY_SIZE = 100

/** Writing without a longer pause is one step of the history. */
private const val HISTORY_PAUSE = 1000L

/**
 * State of a [CfRichTextEditor]. It keeps the text, the formats, and the history.
 *
 * @param linkProtocols other links become text.
 */
@Stable
public class CfRichTextState(
    initialValue: CfRichText = CfRichText(),
    private val linkProtocols: Set<String> = LINK_PROTOCOLS,
) {
    internal var document by mutableStateOf(initialValue.toDocument(linkProtocols))
        private set
    internal val field = TextFieldState(document.text)

    /** The style for the next character, after a format changed without a selection. */
    private var nextStyle by mutableStateOf<CharStyle?>(null)
    private val past = mutableStateListOf<Step>()
    private val future = mutableStateListOf<Step>()
    private var lastInput = 0L

    private class Step(val document: RichTextDocument, val selection: TextRange)

    public val value: CfRichText by derivedStateOf { document.toRichText() }

    /** The text without formats. */
    public val text: String get() = document.text

    public val canUndo: Boolean get() = past.isNotEmpty()
    public val canRedo: Boolean get() = future.isNotEmpty()

    /** Replaces everything. */
    public fun setValue(value: CfRichText) {
        val next = value.toDocument(linkProtocols)
        change(next, TextRange(next.text.length))
    }

    /** Replaces the selection. */
    public fun insert(value: CfRichText) {
        val selection = field.selection
        val inserted = value.toDocument(linkProtocols)
        val line = document.lineAt(selection.min)
        var next = document.replace(selection.min, selection.max, inserted)
        // An empty line takes the type of the new text.
        if (inserted.lines.size == 1 && document.isEmptyLine(selection.min)) next = next.withLines(line, line, inserted.lines.single())
        change(next, TextRange(selection.min + inserted.text.length))
    }

    /** Replaces the selection with [text] in the format of the text before it. */
    public fun insert(text: String) {
        val selection = field.selection
        val style = nextStyle ?: document.styleBefore(selection.min)
        change(document.type(selection.min, selection.max, text, style), TextRange(selection.min + text.length))
    }

    /** The selected text or the next character has the [format]. */
    public fun isActive(format: CfRichTextFormat): Boolean = styles().all { it.has(format) }

    public fun toggle(format: CfRichTextFormat) {
        val on = !isActive(format)
        val selection = field.selection
        if (selection.collapsed) {
            nextStyle = styles().single().with(format, on)
        } else {
            change(document.withStyle(selection.min, selection.max) { it.with(format, on) }, selection)
        }
    }

    /** Type of the line with the cursor. */
    public val blockType: CfRichTextBlockType get() = line().type

    /** Level of the heading with the cursor, or null. */
    public val headingLevel: Int? get() = line().takeIf { it.type == CfRichTextBlockType.Heading }?.level

    /** Changes the selected lines. */
    public fun setBlockType(type: CfRichTextBlockType, level: Int = 2) {
        val selection = field.selection
        val lines = document.lineAt(selection.min)..document.lineAt(selection.max)
        change(document.withLines(lines.first, lines.last, LineStyle(type, level.coerceIn(1, 6))), selection)
    }

    /** Address of the link at the cursor, or null. */
    public val link: String? get() = document.chars.getOrNull(linkRange().min)?.link

    /** Makes the selected text a link. Without a selection, it changes the link at the cursor or inserts [url]. */
    public fun setLink(url: String?) {
        if (url != null && !allowsLink(url)) return
        val selection = field.selection
        val range = linkRange()
        when {
            !range.collapsed -> change(document.withStyle(range.min, range.max) { it.copy(link = url) }, selection)
            url != null -> insert(CfRichText(listOf(CfRichTextBlock(listOf(CfRichTextSpan(url, link = url))))))
        }
    }

    internal fun allowsLink(url: String) = isAllowedLink(url, linkProtocols)

    /** The selection, or the whole link at the cursor. */
    private fun linkRange(): TextRange {
        val selection = field.selection
        if (!selection.collapsed) return selection
        val chars = document.chars
        val url = chars.getOrNull(selection.min)?.link ?: chars.getOrNull(selection.min - 1)?.link ?: return selection
        var start = selection.min
        var end = selection.min
        while (start > 0 && chars[start - 1].link == url) start--
        while (end < chars.size && chars[end].link == url) end++
        return TextRange(start, end)
    }

    private fun line() = document.lines[document.lineAt(field.selection.min.coerceAtMost(document.text.length))]

    /** Styles of the selected characters, or the style of the next character. */
    private fun styles(): List<CharStyle> {
        val selection = field.selection
        val selected = (selection.min until selection.max).filter { document.text[it] != '\n' }.map { document.chars[it] }
        return selected.ifEmpty { listOf(nextStyle ?: document.styleBefore(selection.min)) }
    }

    public fun undo() {
        if (canUndo) restore(past.removeAt(past.lastIndex), future)
    }

    public fun redo() {
        if (canRedo) restore(future.removeAt(future.lastIndex), past)
    }

    private fun restore(step: Step, other: MutableList<Step>) {
        other += Step(document, field.selection)
        show(step.document, step.selection)
    }

    /** A change that is a step of its own. */
    private fun change(next: RichTextDocument, selection: TextRange) {
        record(field.selection)
        show(next, selection)
    }

    private fun show(next: RichTextDocument, selection: TextRange) {
        lastInput = 0
        nextStyle = null
        document = next
        field.edit {
            if (next.text != asCharSequence().toString()) replace(0, length, next.text)
            this.selection = selection
        }
    }

    private fun record(selection: TextRange) {
        past += Step(document, selection)
        if (past.size > HISTORY_SIZE) past.removeAt(0)
        future.clear()
    }

    /** Backspace at the start of a heading or a list item makes it a paragraph. Returns false if there is nothing to do. */
    internal fun onBackspace(): Boolean {
        val selection = field.selection
        if (!selection.collapsed || selection.min != document.lineStart(selection.min) || blockType == CfRichTextBlockType.Paragraph) return false
        setBlockType(CfRichTextBlockType.Paragraph)
        return true
    }

    /** Takes the input of the user from the keyboard, the clipboard, or the input method. */
    internal fun onInput(buffer: TextFieldBuffer, maxLength: Int?) {
        val before = document
        val after = buffer.asCharSequence().toString()
        val selection = buffer.originalSelection
        if (after == before.text) {
            if (buffer.selection != selection) nextStyle = null
            return
        }
        if (maxLength != null && after.length > maxLength && after.length > before.text.length) {
            buffer.revertAllChanges()
            return
        }
        val change = textChange(before.text, after, buffer.selection.max)
        val line = before.lineAt(selection.min)
        val leavesBlock = selection.collapsed && before.lines[line].type != CfRichTextBlockType.Paragraph && when {
            change.inserted == "\n" -> before.lines[line].isList && before.isEmptyLine(selection.min)
            change.inserted.isEmpty() -> change.end == selection.min && change.start == change.end - 1 && before.text[change.start] == '\n'
            else -> false
        }
        if (leavesBlock) {
            buffer.revertAllChanges()
            record(selection)
            document = before.withLines(line, line, LineStyle())
            return
        }
        val now = SystemClock.uptimeMillis()
        if (lastInput == 0L || now - lastInput > HISTORY_PAUSE || !selection.collapsed || '\n' in change.inserted) record(selection)
        lastInput = now
        future.clear()
        val style = when {
            change.start < change.end && nextStyle == null -> before.chars[change.start]
            else -> nextStyle ?: before.styleBefore(change.start)
        }
        document = before.type(change.start, change.end, change.inserted, style)
        if (change.inserted.isNotEmpty()) nextStyle = null
        if (change.inserted == " ") applyShortcut(buffer)
    }

    /** `# `, `- `, and `1. ` at the start of a paragraph change its type. */
    private fun applyShortcut(buffer: TextFieldBuffer) {
        val end = buffer.selection.max
        val start = document.lineStart(end)
        val line = document.lineAt(end)
        if (document.lines[line].type != CfRichTextBlockType.Paragraph) return
        val prefix = document.text.substring(start, end).dropLast(1)
        val style = when {
            prefix == "-" || prefix == "*" -> LineStyle(CfRichTextBlockType.BulletList)
            prefix == "1." -> LineStyle(CfRichTextBlockType.OrderedList)
            prefix.length in 1..6 && prefix.all { it == '#' } -> LineStyle(CfRichTextBlockType.Heading, prefix.length)
            else -> return
        }
        // The first undo brings the characters back.
        record(buffer.selection)
        document = document.type(start, end, "", CharStyle()).withLines(line, line, style)
        buffer.replace(start, end, "")
    }

    internal companion object {
        /** For `rememberSaveable`. The history is not saved. */
        fun saver(linkProtocols: Set<String>): Saver<CfRichTextState, *> = listSaver(
            save = { state ->
                state.value.blocks.flatMap { block ->
                    listOf(block.type.name, block.level, block.spans.size) +
                        block.spans.flatMap { listOf(it.text, it.bold, it.italic, it.code, it.link.orEmpty()) }
                }
            },
            restore = { saved ->
                val values = saved.iterator()
                val blocks = buildList {
                    while (values.hasNext()) {
                        val type = CfRichTextBlockType.valueOf(values.next() as String)
                        val level = values.next() as Int
                        val spans = List(values.next() as Int) {
                            CfRichTextSpan(
                                text = values.next() as String,
                                bold = values.next() as Boolean,
                                italic = values.next() as Boolean,
                                code = values.next() as Boolean,
                                link = (values.next() as String).ifEmpty { null },
                            )
                        }
                        add(CfRichTextBlock(spans, type, level))
                    }
                }
                CfRichTextState(CfRichText(blocks), linkProtocols)
            },
        )
    }
}

/** @param linkProtocols other links become text. */
@Composable
public fun rememberCfRichTextState(
    initialValue: CfRichText = CfRichText(),
    linkProtocols: Set<String> = LINK_PROTOCOLS,
): CfRichTextState = rememberSaveable(saver = CfRichTextState.saver(linkProtocols)) { CfRichTextState(initialValue, linkProtocols) }
