package dev.cofob.design

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.text.TextRange
import kotlinx.coroutines.CompletableDeferred
import org.junit.Assert.assertEquals
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfMessageComposerTest(style: CfStyle) : StyleTest(style) {
    private val field get() = rule.onNode(hasSetTextAction())

    @Test
    fun sendsAndClears() {
        val sent = mutableListOf<String>()
        setContent {
            CfMessageComposer(onSend = {
                sent += it
                it != "keep"
            })
        }
        rule.onNodeWithContentDescription("Send").assertIsNotEnabled()
        field.performTextInput(" Hello ")
        rule.onNodeWithContentDescription("Send").performClick()
        rule.waitForIdle()
        field.assertTextEquals("Message", includeEditableText = false)
        field.performTextInput("keep")
        field.performKeyInput { pressKey(Key.Enter) }
        rule.waitForIdle()
        assertEquals(listOf("Hello", "keep"), sent)
        field.assert(hasText("keep"))
    }

    @Test
    fun blocksWhileItSends() {
        val done = CompletableDeferred<Boolean>()
        setContent { CfMessageComposer({ done.await() }, state = rememberTextFieldState("Hello")) }
        rule.onNodeWithContentDescription("Send").performClick()
        rule.waitForIdle()
        rule.onNodeWithText("Hello").assert(!hasSetTextAction())
        done.complete(true)
        rule.waitForIdle()
        rule.onNodeWithText("Hello").assertDoesNotExist()
    }

    @Test
    fun suggestions() {
        val state = TextFieldState()
        val people = listOf(CfMessageSuggestion("ada", "Ada Green", text = "@Ada"), CfMessageSuggestion("bo", "Bo Lind"))
        setContent {
            CfMessageComposer(
                { true },
                state = state,
                suggestions = listOf(CfMessageSuggestions("@", "People") { query -> people.filter { it.label.startsWith(query, true) } }),
            )
        }
        field.performTextInput("Hi @")
        rule.onNodeWithText("Ada Green").assertExists()
        rule.onNodeWithContentDescription("2 suggestions").assertExists()
        field.performKeyInput {
            pressKey(Key.DirectionDown)
            pressKey(Key.Enter)
        }
        rule.waitForIdle()
        assertEquals("Hi @Bo Lind ", state.text.toString())
        field.performTextInput("@a")
        rule.onNodeWithText("Ada Green").performClick()
        rule.waitForIdle()
        assertEquals("Hi @Bo Lind @Ada ", state.text.toString())
        field.performTextInput("mail@a")
        rule.onNodeWithText("Ada Green").assertDoesNotExist()
    }

    @Test
    fun focusFromTheApplication() {
        val focus = FocusRequester()
        setContent { CfMessageComposer({ true }, focusRequester = focus) }
        rule.runOnIdle { focus.requestFocus() }
        field.assertIsFocused()
    }

    @Test
    fun marks() {
        val state = TextFieldState("We start now", TextRange(3, 9))
        state.toggleTextMark("**")
        assertEquals("We **start** now", state.text.toString())
        assertEquals(TextRange(5, 10), state.selection)
        state.toggleTextMark("*")
        assertEquals("We ***start*** now", state.text.toString())
        state.toggleTextMark("**")
        assertEquals("We *start* now", state.text.toString())
        state.toggleTextMark("**")
        assertEquals("We ***start*** now", state.text.toString())
    }
}
