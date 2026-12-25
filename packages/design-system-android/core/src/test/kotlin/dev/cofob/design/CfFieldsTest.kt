package dev.cofob.design

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentDataType
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performFirstLinkClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfFieldsTest(style: CfStyle) : StyleTest(style) {
    private fun bounds(tag: String) = rule.onNodeWithTag(tag).getUnclippedBoundsInRoot()

    @Test
    fun textareaTakesSeveralLines() {
        val state = TextFieldState()
        setContent { CfTextarea(state, label = "Comment") }
        rule.onNodeWithText("Comment").performTextInput("a\nb")
        assertEquals("a\nb", state.text.toString())
    }

    @Test
    fun textareaGrowsUpToMaxRows() {
        val state = TextFieldState()
        setContent { CfTextarea(state, Modifier.testTag("field"), rows = 2, maxRows = 4) }
        val heights = listOf(0, 3, 9, 20).map { lines ->
            rule.runOnIdle { state.setTextAndPlaceCursorAtEnd("a\n".repeat(lines)) }
            rule.waitForIdle()
            bounds("field").height
        }
        assertTrue("$heights", heights[0] < heights[1])
        assertEquals(heights[2], heights[3])
    }

    @Test
    fun aSecretWithoutATypeIsNotForThePasswordManager() {
        setContent {
            CfPasswordInput(TextFieldState("key"), Modifier.testTag("field"), label = "API key", contentType = null)
        }
        rule.onNodeWithTag("field")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.ContentDataType, ContentDataType.None))
    }

    @Test
    fun passwordIsHiddenUntilTheButtonShowsIt() {
        setContent { CfPasswordInput(TextFieldState("secret"), Modifier.testTag("field"), label = "Password") }
        val field = rule.onNodeWithTag("field")
        val toggle = rule.onNodeWithContentDescription("Show password")
        field.assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Password))
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.ContentType, ContentType.Password))
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.IsPasswordObfuscated, true))
        toggle.assertIsOff().performClick().assertIsOn()
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.IsPasswordObfuscated, false))
    }

    @Test
    fun passwordButtonIsReachableWithTheKeyboard() {
        setContent { CfPasswordInput(TextFieldState("secret"), label = "Password") }
        rule.onNodeWithContentDescription("Show password").requestFocus().performKeyInput { pressKey(Key.Enter) }
        rule.onNodeWithContentDescription("Show password").assertIsOn()
    }

    @Test
    fun searchClears() {
        val state = TextFieldState()
        setContent { CfSearchField(state, label = "Search") }
        rule.onNodeWithContentDescription("Clear search").assertDoesNotExist()
        rule.onNodeWithText("Search").performTextInput("mira")
        rule.onNodeWithContentDescription("Clear search").performClick()
        assertEquals("", state.text.toString())
        rule.onNodeWithText("Search").performTextInput("mira")
        rule.onNodeWithText("Search").performKeyInput { pressKey(Key.Escape) }
        assertEquals("", state.text.toString())
    }

    @Test
    fun searchOnEnter() {
        val searches = mutableListOf<String>()
        setContent { CfSearchField(TextFieldState(), label = "Search", onSearch = { searches += it }) }
        val field = rule.onNodeWithText("Search")
        field.performTextInput("mira")
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.ImeAction, ImeAction.Search)).performImeAction()
        field.performKeyInput { pressKey(Key.Enter) }
        assertEquals(listOf("mira", "mira"), searches)
    }

    @Test
    fun fieldsetTurnsTheControlsOff() {
        setContent {
            CfFieldset("Domain", enabled = false) {
                CfTextField(TextFieldState(), label = "Name")
                CfSwitch(false, {}, label = "Redirect")
                CfButton(onClick = {}) { Text("Save") }
            }
        }
        listOf("Name", "Redirect", "Save").forEach { rule.onNodeWithText(it).assertIsNotEnabled() }
    }

    @Test
    fun errorSummaryMovesTheFocus() {
        val requester = FocusRequester()
        setContent {
            CfForm(summary = "Correct these fields", errors = listOf(CfFormError("Enter a name.", requester))) {
                CfButton(onClick = {}) { Text("Save") }
                CfTextField(TextFieldState(), Modifier.focusRequester(requester), label = "Name")
            }
        }
        rule.onNodeWithText("Enter a name.").performFirstLinkClick()
        rule.onNodeWithText("Name").assertIsFocused()
    }

    private fun layout(width: Dp) = setContent {
        CfFieldLayout(Modifier.requiredWidth(width)) {
            CfField("Room", Modifier.testTag("field")) { Box(Modifier.testTag("control").fillMaxWidth().height(40.dp)) }
        }
    }

    @Test
    fun fieldLayoutPutsTheLabelAtTheSide() {
        layout(500.dp)
        val side = style == CfStyle.Cofob
        assertEquals(side, bounds("control").left - bounds("field").left > 90.dp)
    }

    @Test
    fun fieldLayoutIsStackedInALittleSpace() {
        layout(280.dp)
        assertEquals(bounds("field").left, bounds("control").left)
    }

    private fun list(width: Dp, max: Int = 3): () -> List<TextFieldState> {
        var items by mutableStateOf(listOf(TextFieldState("Mira"), TextFieldState("Ada")))
        setContent {
            CfFieldList(items, { items = it }, { TextFieldState() }, Modifier.requiredWidth(width), max = max) { index, item ->
                CfTextField(item, Modifier.testTag("name $index"), label = "Name")
                CfTextField(TextFieldState(), Modifier.testTag("other $index"), label = "Other")
            }
        }
        return { items }
    }

    @Test
    fun fieldListAddsUpToTheLimit() {
        val items = list(400.dp)
        rule.onNodeWithText("Add").performClick().assertIsNotEnabled()
        rule.onNodeWithTag("name 2").assertIsFocused()
        assertEquals(3, items().size)
    }

    @Test
    fun fieldListRemoves() {
        val items = list(400.dp)
        rule.onNodeWithContentDescription("Remove Item 1").performClick()
        assertEquals(listOf("Ada"), items().map { it.text.toString() })
        rule.onNodeWithContentDescription("Item 1 removed").assertExists()
        rule.onNodeWithText("Add").assertIsFocused()
    }

    @Test
    fun fieldListLines() {
        list(700.dp)
        assertTrue(bounds("name 0").right < bounds("other 0").left)
        assertTrue(bounds("name 1").top >= bounds("name 0").bottom)
        rule.onAllNodesWithText("Name").assertCountEquals(2)
    }
}
