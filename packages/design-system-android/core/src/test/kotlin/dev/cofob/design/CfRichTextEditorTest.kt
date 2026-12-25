package dev.cofob.design

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.insert
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextInputSelection
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextRange
import org.junit.Assert.assertEquals
import org.junit.Test

class CfRichTextEditorTest(style: CfStyle) : StyleTest(style) {
    private lateinit var state: CfRichTextState

    private val html get() = rule.runOnIdle { state.value.toHtml() }
    private val field get() = rule.onNodeWithContentDescription("Note")

    private fun setEditor(vararg blocks: CfRichTextBlock, maxLength: Int? = null) {
        setContent {
            state = rememberCfRichTextState(CfRichText(blocks.toList()))
            CfRichTextEditor(state, "Note", maxLength = maxLength)
        }
    }

    private fun tool(name: String) = rule.onNodeWithContentDescription(name)

    private fun type(text: String) = text.forEach { field.performTextInput(it.toString()) }

    private fun block(text: String, type: CfRichTextBlockType = CfRichTextBlockType.Paragraph) =
        CfRichTextBlock(listOf(CfRichTextSpan(text)), type)

    @Test
    fun formatsTheNextText() {
        setEditor()
        type("a ")
        tool("Bold").performClick()
        tool("Bold").assertIsOn()
        type("b")
        tool("Bold").performClick()
        type("c")
        assertEquals("<p>a <strong>b</strong>c</p>", html)
    }

    @Test
    fun formatsTheSelection() {
        setEditor(block("one two"))
        field.performTextInputSelection(TextRange(4, 7))
        tool("Italic").performClick()
        tool("Code").performClick()
        assertEquals("<p>one <em><code>two</code></em></p>", html)
        tool("Italic").performClick()
        assertEquals("<p>one <code>two</code></p>", html)
        field.performTextInputSelection(TextRange(0, 7))
        tool("Code").assertIsOff()
    }

    @Test
    fun listsContinueAndEnd() {
        setEditor()
        type("- a\nb\n\nc")
        assertEquals("<ul><li>a</li><li>b</li></ul><p>c</p>", html)
        type("\n1. d")
        assertEquals("<ul><li>a</li><li>b</li></ul><p>c</p><ol><li>d</li></ol>", html)
    }

    @Test
    fun aLineAfterAHeadingIsAParagraph() {
        setEditor()
        type("## Title\ntext")
        assertEquals("<h2>Title</h2><p>text</p>", html)
        field.performTextInputSelection(TextRange(0))
        type("\n")
        assertEquals("<p></p><h2>Title</h2><p>text</p>", html)
        field.performTextInputSelection(TextRange(3))
        type("\n")
        assertEquals("<p></p><h2>Ti</h2><h2>tle</h2><p>text</p>", html)
    }

    @Test
    fun backspaceAtTheStartEndsTheList() {
        setEditor(block("a", CfRichTextBlockType.BulletList), block("b", CfRichTextBlockType.BulletList))
        field.performTextInputSelection(TextRange(2))
        field.performKeyInput { pressKey(Key.Backspace) }
        assertEquals("<ul><li>a</li></ul><p>b</p>", html)
        field.performKeyInput { pressKey(Key.Backspace) }
        assertEquals("<ul><li>ab</li></ul>", html)
    }

    @Test
    fun aDeletedLineBreakFromTheInputMethodEndsTheList() {
        val document = CfRichText(listOf(block("a"), block("b", CfRichTextBlockType.BulletList)))
        val state = CfRichTextState(document)
        val buffer = TextFieldState("a\nb", TextRange(2))
        buffer.edit {
            replace(1, 2, "")
            state.onInput(this, maxLength = null)
        }
        assertEquals("<p>a</p><p>b</p>", state.value.toHtml())
        assertEquals("a\nb", buffer.text.toString())
    }

    @Test
    fun undoRestoresTheFormats() {
        setEditor(block("one"))
        field.performTextInputSelection(TextRange(0, 3))
        field.performKeyInput { withKeyDown(Key.CtrlLeft) { pressKey(Key.B) } }
        assertEquals("<p><strong>one</strong></p>", html)
        field.performTextInput("two")
        assertEquals("<p><strong>two</strong></p>", html)
        field.performKeyInput { withKeyDown(Key.CtrlLeft) { pressKey(Key.Z) } }
        assertEquals("<p><strong>one</strong></p>", html)
        tool("Undo").performClick()
        assertEquals("<p>one</p>", html)
        tool("Undo").assertIsNotEnabled()
        tool("Redo").performClick()
        assertEquals("<p><strong>one</strong></p>", html)
    }

    @Test
    fun undoTakesBackTheShortcut() {
        setEditor()
        type("- ")
        assertEquals("<ul><li></li></ul>", html)
        tool("Undo").performClick()
        assertEquals("<p>- </p>", html)
    }

    @Test
    fun editsALink() {
        setEditor(block("the guide"))
        field.performTextInputSelection(TextRange(4, 9))
        tool("Link").performClick()
        rule.onNode(hasSetTextAction() and hasText("URL")).performTextInput("java script:x")
        rule.onNodeWithText("Apply").performClick()
        rule.onNodeWithText("Enter a valid URL.").assertExists()
        rule.onNode(hasSetTextAction() and hasText("URL")).performTextReplacement("example.com")
        rule.onNodeWithText("Apply").performClick()
        assertEquals("<p>the <a href=\"https://example.com\">guide</a></p>", html)
        // The text after the link is not a part of it.
        field.performTextInputSelection(TextRange(9))
        type(".")
        assertEquals("<p>the <a href=\"https://example.com\">guide</a>.</p>", html)
        field.performTextInputSelection(TextRange(6))
        tool("Link").performClick()
        rule.onNodeWithText("Remove").performClick()
        assertEquals("<p>the guide.</p>", html)
    }

    @Test
    fun choosesAHeading() {
        setEditor(block("Title"))
        tool("Text style, Text").performClick()
        rule.onNodeWithText("Heading 1").performClick()
        assertEquals("<h1>Title</h1>", html)
        tool("Text style, Heading 1").assertExists()
    }

    @Test
    fun maxLength() {
        setEditor(maxLength = 3)
        field.performTextInput("abc")
        field.performTextInput("d")
        assertEquals("<p>abc</p>", html)
    }

    @Test
    fun aListHasNoMoreRowsThanLines() {
        lateinit var results: MutableList<TextLayoutResult>
        setEditor(block("a", CfRichTextBlockType.BulletList), block("b", CfRichTextBlockType.OrderedList), block("c"), block("", CfRichTextBlockType.BulletList))
        rule.runOnIdle { results = mutableListOf() }
        field.performSemanticsAction(SemanticsActions.GetTextLayoutResult) { val _ = it(results) }
        assertEquals(4, results.single().lineCount)
    }

    @Test
    fun survivesTheRecreationOfTheActivity() {
        val restoration = StateRestorationTester(rule)
        restoration.setContent {
            CofobTheme(CfStyle.Cofob) {
                state = rememberCfRichTextState()
                CfRichTextEditor(state, "Note")
            }
        }
        type("# a")
        state.insert(CfRichText(listOf(CfRichTextBlock(listOf(CfRichTextSpan("b", link = "https://a.b"))))))
        val before = html
        restoration.emulateSavedInstanceStateRestore()
        assertEquals(before, html)
        assertEquals("<h1>a<a href=\"https://a.b\">b</a></h1>", before)
    }

    @Test
    fun onlyAllowedLinks() {
        val link = { url: String -> CfRichText(listOf(CfRichTextBlock(listOf(CfRichTextSpan("a", link = url))))) }
        assertEquals("<p>a</p>", CfRichTextState(link("javascript:alert(1)")).value.toHtml())
        assertEquals("<p>a</p>", CfRichTextState(link("irc://a.b")).value.toHtml())
        assertEquals("<p><a href=\"irc://a.b\">a</a></p>", CfRichTextState(link("irc://a.b"), setOf("irc")).value.toHtml())
        assertEquals("<p><a href=\"/a?b=&quot;c:d\">a</a></p>", CfRichTextState(link("/a?b=\"c:d")).value.toHtml())
    }

    @Test
    fun findsTheChange() {
        fun change(before: String, after: String, cursor: Int) = textChange(before, after, cursor).run { "$start-$end:$inserted" }
        assertEquals("2-2:l", change("hello", "helllo", 3))
        assertEquals("3-4:", change("hello", "helo", 3))
        assertEquals("0-3:", change("abc", "", 0))
        assertEquals("1-2:xy", change("abc", "axyc", 3))
    }
}
