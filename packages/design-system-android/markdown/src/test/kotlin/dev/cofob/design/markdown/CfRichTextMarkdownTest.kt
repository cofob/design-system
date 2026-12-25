package dev.cofob.design.markdown

import dev.cofob.design.CfRichText
import dev.cofob.design.CfRichTextBlock
import dev.cofob.design.CfRichTextSpan
import dev.cofob.design.CfRichTextState
import org.junit.Assert.assertEquals
import org.junit.Test

class CfRichTextMarkdownTest {
    /** Reads the text as the editor does and writes it again. */
    private fun again(markdown: String) = CfRichTextState(cfRichTextFromMarkdown(markdown)).value.toMarkdown()

    @Test
    fun keepsTheFormats() {
        val markdown = """
            ## Release plan

            - Write the **notes**
            - Publish *the* `package`

            See the [**new** guide](https://example.com/guide).

            1. One
            2. Two
        """.trimIndent()
        assertEquals(markdown, again(markdown))
    }

    @Test
    fun nestedFormats() {
        for (markdown in listOf("**a*b***", "***a** b*", "a**b**c", "**`a`** b", "\\*a\\* \\# [b\\]")) {
            assertEquals(cfRichTextFromMarkdown(markdown), cfRichTextFromMarkdown(again(markdown)))
        }
    }

    @Test
    fun spacesAreOutsideOfTheFormats() {
        val spans = listOf(CfRichTextSpan("a"), CfRichTextSpan(" b ", bold = true), CfRichTextSpan("c"), CfRichTextSpan(" ", italic = true))
        assertEquals("a **b** c", CfRichText(listOf(CfRichTextBlock(spans))).toMarkdown().trim())
    }

    @Test
    fun writesMarksAsText() {
        for (text in listOf("# a", "- a", "1. a", "*a*", "<b>", "[a](b)", "`a`", "a_b_c", "> a", "\\")) {
            assertEquals(text, cfRichTextFromMarkdown(CfRichText(text).toMarkdown()).text)
        }
    }

    @Test
    fun otherMarkdownIsText() {
        assertEquals("quote\ncode\n<b>x</b>\nouter\ninner", cfRichTextFromMarkdown("> quote\n\n```\ncode\n```\n\n<b>x</b>\n\n- outer\n  - inner").text)
    }

    @Test
    fun emptyText() {
        assertEquals("", CfRichText().toMarkdown())
        assertEquals(CfRichText(), cfRichTextFromMarkdown(""))
    }
}
