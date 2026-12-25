package dev.cofob.design

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.Clipboard
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasStateDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.text.Paragraph
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CfProseTest(style: CfStyle) : StyleTest(style) {
    @Test
    fun terminalColors() {
        val output = "\u001b[32m✓\u001b[0m ok \u001b[1;38;5;196mred\u001b[22m x\u001b[38:2::1:2:3my\u001b[m\u001b[>4;2mz"
        val tokens = tokenizeTerminalOutput(output)
        assertEquals(listOf("✓", " ok ", "red", " x", "y", "z"), tokens.map { it.value })
        assertEquals(TerminalStyle(TerminalColor.Palette(2)), tokens[0].style)
        assertEquals(TerminalStyle(), tokens[1].style)
        assertEquals(TerminalStyle(TerminalColor.Rgb(255, 0, 0), bold = true), tokens[2].style)
        assertEquals(TerminalStyle(TerminalColor.Rgb(1, 2, 3)), tokens[4].style)
        assertEquals(TerminalStyle(), tokens[5].style)
    }

    @Test
    fun terminalLinksAndOtherSequences() {
        val link = { url: String -> tokenizeTerminalOutput("\u001b]8;;$url\u0007go\u001b]8;;\u0007") }
        assertEquals("https://example.com", link("https://example.com").single().href)
        assertEquals(null, link("javascript:alert(1)").single().href)
        // Moves of the cursor, titles, and a sequence without an end do not hide the text.
        assertEquals("abc", tokenizeTerminalOutput("a\u001b[2Jb\u001b]0;title\u001b\\c").joinToString("") { it.value })
    }

    @Test
    fun bashTokens() {
        val source = "A=1 sudo npm run \"x y\" --mode 3 && echo \$HOME # end"
        val tokens = cfTokenizeBash(source)
        assertEquals(source, tokens.joinToString("") { it.value })
        val kinds = tokens.filter { it.value.isNotBlank() }.associate { it.value.trim() to it.kind }
        assertEquals(CfCodeTokenKind.Variable, kinds["A=1"])
        assertEquals(CfCodeTokenKind.Command, kinds["npm"])
        assertEquals(CfCodeTokenKind.String, kinds["\"x y\""])
        assertEquals(CfCodeTokenKind.Option, kinds["--mode"])
        assertEquals(CfCodeTokenKind.Number, kinds["3"])
        assertEquals(CfCodeTokenKind.Command, kinds["echo"])
        assertEquals(CfCodeTokenKind.Variable, kinds["\$HOME"])
        assertEquals(CfCodeTokenKind.Comment, kinds["# end"])
    }

    @Test
    fun columnsShareTheWidth() {
        assertEquals(listOf(50, 100), columnWidths(listOf(10, 20), listOf(50, 100), 200))
        assertEquals(listOf(30, 60), columnWidths(listOf(10, 20), listOf(50, 100), 90))
        assertEquals(listOf(10, 20), columnWidths(listOf(10, 20), listOf(50, 100), 5))
    }

    /** Between two elements, only the larger space counts, and there is no space at the edges. */
    @Test
    fun marginsCollapse() {
        setContent {
            CfProse(Modifier.testTag("prose")) {
                Paragraph("One")
                Paragraph("Two")
            }
        }
        val prose = rule.onNodeWithTag("prose").getUnclippedBoundsInRoot()
        val one = rule.onNodeWithText("One").getUnclippedBoundsInRoot()
        val two = rule.onNodeWithText("Two").getUnclippedBoundsInRoot()
        assertEquals(prose.top, one.top)
        assertEquals(prose.bottom, two.bottom)
        assertTrue((two.top - one.bottom).value in 15f..18f)
    }

    @Test
    fun listsHaveNumbersAndTasks() {
        setContent {
            CfProse {
                NumberedList(start = 3) {
                    Item("First")
                    Item("Second")
                }
                BulletList { Item("Task", checked = true) }
            }
        }
        rule.onNodeWithText("3.", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("4.", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Task").assert(hasStateDescription("Completed"))
    }

    @Test
    fun filesOfACodeBlock() {
        setContent { CfCodeBlock(listOf(CfCodeFile("a.txt", "first"), CfCodeFile("b.txt", "second"))) }
        rule.onNodeWithText("a.txt").assertIsSelected()
        rule.onNodeWithText("first").assertExists()
        rule.onNodeWithText("b.txt").performClick()
        rule.onNodeWithText("second").assertExists()
        rule.onNodeWithText("first").assertDoesNotExist()
    }

    @Test
    fun copiesACommand() {
        lateinit var clipboard: Clipboard
        setContent {
            clipboard = LocalClipboard.current
            CfTerminalCodeBlock(listOf(CfTerminalEntry("ls"), CfTerminalEntry("npm ci", "done")))
        }
        rule.onNodeWithContentDescription("Copy command 2").performClick()
        rule.waitForIdle()
        val entry = runBlocking { clipboard.getClipEntry() }
        assertEquals("npm ci", entry!!.clipData.getItemAt(0).text.toString())
        rule.onNodeWithText("Copied").assertExists()
    }

    @Test
    fun theContentsFollowTheScroll() {
        lateinit var scroll: ScrollState
        lateinit var sections: CfSectionState
        setContent {
            scroll = rememberScrollState()
            sections = rememberCfSectionState(scroll)
            Column {
                CfTableOfContents(listOf("a", "b", "c").map { CfTableOfContentsItem(it, "To $it") }, sections)
                Column(Modifier.height(200.dp).verticalScroll(scroll).cfSections(sections)) {
                    for (id in listOf("a", "b", "c")) Box(Modifier.cfSection(sections, id).size(100.dp, 300.dp))
                    Spacer(Modifier.height(20.dp))
                }
            }
        }
        rule.waitForIdle()
        assertEquals("a", sections.activeId)
        rule.onNodeWithText("To b").performClick()
        rule.waitForIdle()
        assertEquals("b", sections.activeId)
        rule.onNodeWithText("To b").assertIsSelected()
        with(rule.density) { assertEquals(300.dp.roundToPx(), scroll.value) }
        rule.runOnIdle { runBlocking { scroll.scrollTo(scroll.maxValue) } }
        assertEquals("c", sections.activeId)
    }
}
