package dev.cofob.examples.messenger

import android.view.KeyEvent
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.waitUntilAtLeastOneExists
import androidx.compose.ui.test.waitUntilDoesNotExist
import dev.cofob.examples.messenger.data.ME
import kotlinx.coroutines.ExperimentalCoroutinesApi
import org.junit.Assert.assertEquals
import org.junit.Test
import org.robolectric.RuntimeEnvironment

@OptIn(ExperimentalTestApi::class, ExperimentalCoroutinesApi::class)
class MessengerTest : AppTest() {
    private val messenger get() = app.messenger.getCompleted()
    private val lastMessage get() = messenger.state.value.messages("ridge").last()

    @Test
    fun backGoesToTheList() {
        val activity = start()
        rule.onNodeWithText("Ridge walk").performClick()
        rule.onNodeWithText("5 members").assertIsDisplayed()
        activity.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        rule.waitUntilDoesNotExist(hasText("5 members"))
        rule.onNodeWithText("Ada Reyes").assertIsDisplayed()
    }

    @Test
    fun repliesFromTheMenuOfAMessage() {
        start()
        rule.onNodeWithText("Ridge walk").performClick()
        val answered = lastMessage
        rule.onNodeWithText(answered.content.text).performTouchInput { longClick() }
        rule.onNodeWithText("Reply").performClick()
        rule.onNodeWithContentDescription("Cancel reply").assertIsDisplayed()
        rule.onNode(hasSetTextAction()).performTextInput("The train is fine.")
        rule.onNodeWithContentDescription("Send").performClick()
        rule.onNodeWithText("The train is fine.").assertIsDisplayed()
        assertEquals(answered.id, lastMessage.replyTo)
    }

    @Test
    fun writesAndEditsWithTheKeyboard() {
        start()
        rule.onNodeWithText("Ridge walk").performClick()
        val field = rule.onNode(hasSetTextAction())
        field.performClick()
        field.performTextInput("See you at 7:45")
        field.performKeyInput { pressKey(Key.Enter) }
        rule.waitUntil { lastMessage.author == ME }
        field.performKeyInput { pressKey(Key.DirectionUp) }
        rule.onNodeWithContentDescription("Cancel editing").assertIsDisplayed()
        field.performTextInput(".")
        field.performKeyInput { pressKey(Key.Enter) }
        rule.waitUntil { lastMessage.edited }
        assertEquals("See you at 7:45.", lastMessage.content.text)
    }

    @Test
    fun searchOpensAMessage() {
        start()
        rule.onNode(hasSetTextAction()).performTextInput("last bus")
        rule.waitUntilAtLeastOneExists(hasText("Messages"))
        rule.onAllNodesWithText("last bus", substring = true).onLast().performClick()
        rule.waitUntilAtLeastOneExists(hasText("5 members"))
    }

    @Test
    fun tabletShowsThreeColumns() {
        RuntimeEnvironment.setQualifiers("w1280dp-h800dp-xhdpi")
        val activity = start()
        // The button of the chat and the button of the column.
        rule.onAllNodesWithContentDescription("Close information").assertCountEquals(2)
        activity.onActivity {
            it.dispatchKeyEvent(KeyEvent(0, 0, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_K, 0, KeyEvent.META_CTRL_ON or KeyEvent.META_CTRL_LEFT_ON))
        }
        rule.onNodeWithContentDescription("Search").assertIsFocused()
    }
}
