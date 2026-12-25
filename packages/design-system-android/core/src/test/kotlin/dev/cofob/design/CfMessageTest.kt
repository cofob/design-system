package dev.cofob.design

import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import kotlinx.coroutines.flow.drop
import org.junit.Assert.assertEquals
import org.junit.Test

class CfMessageTest(style: CfStyle) : StyleTest(style) {
    @Test
    fun pollResultsIncludeTheUser() {
        val options = listOf(CfPollOption("a", "A", votes = 1), CfPollOption("b", "B", votes = 3), CfPollOption("c", "C"))
        val results = pollResults(options, setOf("a", "b"))
        assertEquals(6, results.total)
        assertEquals(listOf(33, 67, 0), results.shares)
        assertEquals(listOf(0), pollResults(options.drop(2), emptySet()).shares)
    }

    @Test
    fun pollVotesAndChanges() {
        setContent { CfPoll("Day?", listOf(CfPollOption("sat", "Saturday", votes = 1), CfPollOption("sun", "Sunday"))) }
        rule.onNodeWithText("Vote").assertIsNotEnabled()
        rule.onNodeWithText("Sunday").performClick()
        rule.onNodeWithText("Vote").performClick()
        rule.onNodeWithText("2 votes").assertExists()
        rule.onAllNodesWithText("50%", substring = true).assertCountEquals(2)
        rule.onNodeWithText("Sunday", substring = true).assertIsNotEnabled()
        rule.onNodeWithText("Change vote").performClick()
        rule.onNodeWithText("1 vote").assertExists()
        // The last answer stays selected.
        rule.onNodeWithText("Sunday").assertIsSelected()
    }

    @Test
    fun reactionsToggle() {
        val toggled = mutableListOf<String>()
        setContent { CfReactions(listOf(CfReaction("up", "Thumbs up", "+", 3, selected = true)), onToggle = { toggled += it }) }
        rule.onNodeWithContentDescription("Thumbs up").assertIsOn().performClick()
        assertEquals(listOf("up"), toggled)
    }

    @Test
    fun attachmentButtons() {
        val calls = mutableListOf<String>()
        setContent {
            CfAttachmentList(
                listOf(CfAttachment("1", "Plan.zip"), CfAttachment("2", "Notes.txt", error = "No connection")),
                onRemove = { calls += "remove $it" },
                onRetry = { calls += "retry $it" },
            )
        }
        rule.onNodeWithContentDescription("Remove Plan.zip").performClick()
        rule.onNodeWithContentDescription("Retry Notes.txt").performClick()
        rule.onNodeWithContentDescription("Retry Plan.zip").assertDoesNotExist()
        assertEquals(listOf("remove 1", "retry 2"), calls)
        assertEquals(listOf("ZIP", "", "DOCX"), listOf("a.zip", "a.package", "b.c.docx").map(::fileExtension))
    }

    @Test
    fun emojiSearch() {
        val chosen = mutableListOf<String>()
        val items = listOf(CfEmojiPickerItem("tree", "Tree", "T", "forest"), CfEmojiPickerItem("sun", "Sun", "S", "weather"))
        setContent { CfEmojiPicker(listOf(CfEmojiPickerGroup("nature", "Nature", items)), { chosen += it.id }) }
        rule.onNode(hasSetTextAction()).performTextInput("fore")
        rule.onNodeWithContentDescription("Sun").assertDoesNotExist()
        rule.onNodeWithContentDescription("Tree").performClick()
        assertEquals(listOf("tree"), chosen)
        rule.onNode(hasSetTextAction()).performTextInput("x")
        rule.onNodeWithText("Nothing found").assertExists()
    }
}
