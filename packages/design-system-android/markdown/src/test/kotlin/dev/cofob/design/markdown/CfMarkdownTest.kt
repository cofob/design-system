package dev.cofob.design.markdown

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performFirstLinkClick
import dev.cofob.design.CfStyle
import dev.cofob.design.StyleTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CfMarkdownTest(style: CfStyle) : StyleTest(style) {
    @Test
    fun headingsHaveDifferentIds() {
        val headings = cfMarkdownHeadings("# Hello, *world*!\n## Setup\n### Setup\n# ?")
        assertEquals(listOf("hello-world", "setup", "setup-1", "section"), headings.map { it.id })
        assertEquals("Hello, world!", headings[0].text)
        assertEquals(listOf(1, 2, 3, 1), headings.map { it.level })
    }

    @Test
    fun onlyAllowedUrls() {
        val https = listOf("https")
        assertTrue(isAllowedUrl("https://a.b", https))
        assertTrue(isAllowedUrl("/page", https))
        assertTrue(isAllowedUrl("//a.b", https))
        assertTrue(isAllowedUrl("a?b=c:d", https))
        for (url in listOf("javascript:alert(1)", "java\nscript:alert(1)", " JAVASCRIPT:x", "http://a.b", "file:///x")) {
            assertFalse(url, isAllowedUrl(url, https))
        }
    }

    @Test
    fun codeMeta() {
        val meta = parseCodeMeta("title=\"a b.kt\" {2,4-6}")
        assertEquals("a b.kt", meta.title)
        assertEquals(setOf(2, 4, 5, 6), meta.highlightLines)
        assertEquals(10_000, parseCodeMeta("{1-999999999}").highlightLines.size)
        assertEquals(null, parseCodeMeta(null).title)
    }

    @Test
    fun untrustedLinksAndHtmlStayText() {
        setContent { CfMarkdown("[one](javascript:alert) [two](https://example.com) <b>x</b> [three](/page)") }
        val text = rule.onNodeWithText("one two <b>x</b> three").fetchSemanticsNode().config[SemanticsProperties.Text].single()
        val links = text.getLinkAnnotations(0, text.length).map { text.substring(it.start, it.end) }
        assertEquals(listOf("two"), links)
    }

    @Test
    fun mentionsAreLinksButNotInCodeAndLinks() {
        val opened = mutableListOf<String>()
        val mentions = CfMarkdownMentions(Regex("(?<![\\w/])#(\\d+)")) { match ->
            CfMarkdownMention("/card/${match.groupValues[1]}", match.value, "Title", isDone = true).takeIf { match.value != "#9" }
        }
        setContent {
            CfMarkdown("a_#1 **#2**, #9 `#3` [x #4](https://a.b/#5) https://a.b/?q#6 _#7_", mentions = mentions, onLinkClick = { opened += it })
        }
        val text = rule.onNodeWithText("#2 Title", substring = true).fetchSemanticsNode().config[SemanticsProperties.Text].single()
        val links = text.getLinkAnnotations(0, text.length).map { text.substring(it.start, it.end) }
        assertEquals(listOf("#2 Title", "x #4", "https://a.b/?q#6", "#7 Title"), links)
        assertEquals("a_#1 #2 Title, #9 #3 x #4 https://a.b/?q#6 #7 Title", text.text)
        rule.onNodeWithText("#2 Title", substring = true).performFirstLinkClick()
        assertEquals(listOf("/card/2"), opened)
    }

    @Test
    fun theAppOpensLinks() {
        val opened = mutableListOf<String>()
        setContent { CfMarkdown("[page](/page)", onLinkClick = { opened += it }) }
        rule.onNodeWithText("page").performFirstLinkClick()
        assertEquals(listOf("/page"), opened)
    }

    @Test
    fun anImageDividesTheText() {
        val components = CfMarkdownComponents(image = { Text("Image ${it.alt} from ${it.url}") })
        setContent { CfMarkdown("Before ![a fox](https://a.b/c.webp) after", components = components) }
        rule.onNodeWithText("Before ").assertExists()
        rule.onNodeWithText("Image a fox from https://a.b/c.webp").assertExists()
        rule.onNodeWithText(" after").assertExists()
    }

    @Test
    fun withoutAnImageTheTextIsShown() {
        setContent { CfMarkdown("See ![a fox](https://a.b/c.webp).") }
        rule.onNodeWithText("See a fox.").assertExists()
    }

    @Test
    fun footnotesHaveNumbers() {
        setContent { CfMarkdown("One[^b] two[^a].\n\n[^a]: First\n[^b]: Second") }
        rule.onNodeWithText("One1 two2.").assertExists()
        rule.onNodeWithText("Second ↩").assertExists()
    }

    /** A text with very many levels must not stop the application. */
    @Test
    fun deepText() {
        setContent {
            Column {
                CfMarkdown(">".repeat(5000) + "x")
                CfMarkdown("*a ".repeat(3000) + "b*".repeat(3000), inline = true)
            }
        }
        rule.waitForIdle()
    }
}
