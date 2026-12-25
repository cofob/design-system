package dev.cofob.design

import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasScrollToIndexAction
import androidx.compose.ui.test.isToggleable
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeDown
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.ZoneOffset
import java.util.Locale
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CfChatThreadTest(style: CfStyle) : StyleTest(style) {
    private fun messages(range: IntRange) = range.map { CfChatMessage("$it", "Mira", "Message $it") }

    private fun thread(initial: List<CfChatMessage>, content: @Composable (List<CfChatMessage>) -> Unit): (List<CfChatMessage>) -> Unit {
        var current by mutableStateOf(initial)
        setContent { content(current) }
        return {
            current = it
            rule.waitForIdle()
        }
    }

    private fun top(id: Int) = rule.onNodeWithText("Message $id", substring = true).getUnclippedBoundsInRoot().top

    @Test
    fun opensAtTheEndAndFollows() {
        val set = thread(messages(1..10_000)) { CfChatThread(it, Modifier.height(300.dp)) }
        rule.onNodeWithText("Message 10000", substring = true).assertIsDisplayed()
        rule.onNodeWithText("Message 1", substring = false).assertDoesNotExist()
        set(messages(1..10_001))
        rule.onNodeWithText("Message 10001", substring = true).assertIsDisplayed()
    }

    @Test
    fun olderMessagesDoNotMoveTheView() {
        lateinit var state: CfChatThreadState
        val set = thread(messages(100..130)) {
            state = rememberCfChatThreadState()
            CfChatThread(it, Modifier.height(300.dp), state)
        }
        rule.onNode(hasScrollToIndexAction()).performTouchInput { swipeDown() }
        rule.waitForIdle()
        assertFalse(state.atEnd)
        val visible = (100..130).first { rule.onAllNodesWithText("Message $it", substring = true).fetchSemanticsNodes().isNotEmpty() } + 1
        val before = top(visible)
        set(messages(1..130))
        assertEquals(before, top(visible))
    }

    @Test
    fun countsNewMessages() {
        lateinit var state: CfChatThreadState
        val set = thread(messages(1..30)) {
            state = rememberCfChatThreadState()
            CfChatThread(it, Modifier.height(300.dp), state)
        }
        rule.onNode(hasScrollToIndexAction()).performTouchInput { swipeDown() }
        set(messages(1..32))
        rule.onNodeWithText("New messages", substring = true).assertTextContains("2", substring = true).performClick()
        rule.onNodeWithText("Message 31", substring = true).assertIsDisplayed()
        rule.onNodeWithText("New messages", substring = true).assertDoesNotExist()
        // An own message always goes to the end.
        rule.onNode(hasScrollToIndexAction()).performTouchInput { swipeDown() }
        set(messages(1..32) + CfChatMessage("33", "Jonas", "Message 33", own = true))
        rule.onNodeWithText("Message 33", substring = true).assertIsDisplayed()
    }

    @Test
    fun manyNewMessagesDoNotMoveTheView() {
        val set = thread(messages(1..30)) { CfChatThread(it, Modifier.height(300.dp)) }
        rule.onNode(hasScrollToIndexAction()).performTouchInput { swipeDown() }
        rule.waitForIdle()
        val visible = (1..30).first { rule.onAllNodesWithText("Message $it", substring = false).fetchSemanticsNodes().isNotEmpty() } + 1
        val before = rule.onNodeWithText("Message $visible").getUnclippedBoundsInRoot().top
        set(messages(1..2030))
        assertEquals(before, rule.onNodeWithText("Message $visible").getUnclippedBoundsInRoot().top)
    }

    @Test
    fun opensAtUnread() {
        thread(messages(1..60)) { CfChatThread(it, Modifier.height(400.dp), unreadFrom = "30") }
        rule.onNodeWithText("New messages").assertIsDisplayed()
        val top = rule.onNodeWithText("New messages").getUnclippedBoundsInRoot().top
        assertTrue("$top", top in 60.dp..130.dp)
    }

    @Test
    fun loadsOlderMessages() {
        var first by mutableIntStateOf(9_960)
        setContent {
            CfChatThread(
                messages(first..10_000),
                Modifier.height(300.dp),
                onLoadOlder = { first -= 40 },
            )
        }
        rule.waitForIdle()
        assertEquals(9_960, first)
        repeat(12) {
            rule.onNode(hasScrollToIndexAction()).performTouchInput { swipeDown() }
            rule.waitForIdle()
        }
        assertTrue("$first", first < 9_960)
    }

    @Test
    fun showsAMessage() {
        lateinit var state: CfChatThreadState
        lateinit var scope: CoroutineScope
        setContent {
            state = rememberCfChatThreadState()
            scope = rememberCoroutineScope()
            CfChatThread(messages(1..1000), Modifier.height(300.dp), state)
        }
        var found: Boolean? = null
        rule.runOnIdle { scope.launch { found = state.showMessage("missing") } }
        rule.waitForIdle()
        assertEquals(false, found)
        rule.runOnIdle { scope.launch { found = state.showMessage("500") } }
        rule.waitForIdle()
        rule.onNodeWithText("Message 500").assertIsDisplayed()
    }

    @Test
    fun selectsMessages() {
        var selected by mutableStateOf(setOf("1"))
        setContent { CfChatThread(messages(1..2), selected = selected, onSelectedChange = { selected = it }) }
        rule.onAllNodesWithContentDescription("Select message: Mira").assertCountEquals(2)
        rule.onAllNodes(isToggleable())[0].performClick()
        rule.onAllNodes(isToggleable())[1].performClick()
        assertEquals(1, selected.size)
    }

    @Test
    fun menuOfAMessage() {
        val chosen = mutableListOf<String>()
        setContent {
            CfChatThread(
                messages(1..2),
                menu = { listOf(CfMenuItem("copy", "Copy ${it.id}")) },
                onMenuSelect = { message, item -> chosen += "${message.id} ${item.id}" },
            )
        }
        rule.onNodeWithText("Message 1", substring = true).performTouchInput { longClick() }
        rule.onNodeWithText("Copy 2").assertDoesNotExist()
        rule.onNodeWithText("Copy 1").performClick()
        rule.onNodeWithText("Message 2", substring = true).performSemanticsAction(SemanticsActions.OnLongClick)
        rule.onNodeWithText("Copy 2").performClick()
        assertEquals(listOf("1 copy", "2 copy"), chosen)
    }

    @Test
    fun announcesTheSummary() {
        val photo = CfChatMessage("3", "Mira", summary = "Photo") { Text("Image") }
        val set = thread(messages(1..2)) { CfChatThread(it, Modifier.height(300.dp)) }
        set(messages(1..2) + photo)
        rule.onNodeWithContentDescription("Mira: Photo").assertExists()
    }

    @Test
    fun retriesAndGroups() {
        val retried = mutableListOf<String>()
        val day = Instant.parse("2026-07-19T16:20:00Z")
        val list = listOf(
            CfChatMessage("1", "Mira", "One", day),
            CfChatMessage("2", "Mira", "Two", day.plusSeconds(60)),
            CfChatMessage("3", "Mira", "Three", day.plusSeconds(86_400)),
            CfChatMessage("4", "Jonas", "Four", own = true, status = CfChatMessageStatus.Failed),
        )
        val rows = ChatRows(list, ZoneOffset.UTC, Locale.UK, emptyMap())
        assertEquals(listOf(true, false, true, true, true), (0..4).map(rows::startsGroup))
        assertEquals(listOf("19 July 2026", null, "20 July 2026", null), (0..3).map(rows::date))
        setContent { CfChatThread(list, Modifier.height(500.dp), onRetry = { retried += it.id }) }
        rule.onNodeWithText("Retry").performClick()
        assertEquals(listOf("4"), retried)
    }
}
