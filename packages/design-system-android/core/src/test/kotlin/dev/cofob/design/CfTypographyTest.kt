package dev.cofob.design

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.platform.WindowInfo
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performFirstLinkClick
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CfTypographyTest(style: CfStyle) : StyleTest(style) {
    private val headings = SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading)

    @Test
    fun heading() {
        setContent {
            Column {
                CfHeading("Title")
                CfHeading {
                    Text("Notes on ")
                    CfBlueLine("web design")
                }
            }
        }
        rule.onAllNodes(headings).assertCountEquals(2)
        rule.onNodeWithText("Title").assert(headings)
    }

    @Test
    fun headingGrowsWithTheWindow() {
        val sizes = mutableListOf<Float>()
        setContent {
            listOf(320, 760, 1200, 2000).forEach {
                val window = DpSize(it.dp, 800.dp)
                CompositionLocalProvider(LocalWindowInfo provides TestWindow(window)) {
                    sizes += headingStyle(level = 1, size = null).fontSize.value
                }
            }
        }
        rule.runOnIdle {
            val (small, medium, large, larger) = sizes
            assertTrue("$sizes", small < medium && medium < large)
            assertEquals(large, larger)
        }
    }

    @Test
    fun linkClick() {
        var clicks = 0
        setContent { CfLink("Projects", onClick = { clicks++ }) }
        rule.onNodeWithText("Projects").performFirstLinkClick()
        rule.runOnIdle { assertEquals(1, clicks) }
    }

    @Test
    fun linkOpensTheUrl() {
        var opened = ""
        val handler = object : UriHandler {
            override fun openUri(uri: String) {
                opened = uri
            }
        }
        setContent {
            CompositionLocalProvider(LocalUriHandler provides handler) { CfLink("Notes", url = "https://example.com/") }
        }
        rule.onNodeWithText("Notes").performFirstLinkClick()
        rule.runOnIdle { assertEquals("https://example.com/", opened) }
    }

    @Test
    fun highlight() {
        setContent {
            Column {
                CfHighlight("Back up the backup server.", query = "back")
                CfHighlight("IT works, and it is fast.", query = "IT", caseSensitive = true)
                CfHighlight("Nothing.", query = "")
            }
        }
        assertEquals(listOf(0 to 4, 12 to 16), marks("Back up the backup server."))
        assertEquals(listOf(0 to 2), marks("IT works, and it is fast."))
        assertEquals(emptyList<Pair<Int, Int>>(), marks("Nothing."))
    }

    @Test
    fun highlightAsText() {
        setContent { Text(cfHighlight("Back up the server.", query = "server")) }
        assertEquals(listOf(12 to 18), marks("Back up the server."))
    }

    private fun marks(text: String) = rule.onNodeWithText(text).fetchSemanticsNode()
        .config[SemanticsProperties.Text].single().spanStyles.map { it.start to it.end }
}

private class TestWindow(override val containerDpSize: DpSize) : WindowInfo {
    override val isWindowFocused = true
}
