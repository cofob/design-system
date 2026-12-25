package dev.cofob.design

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.error
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isPopup
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.delay
import org.junit.Assert.assertEquals
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfMenuFieldTest(style: CfStyle) : StyleTest(style) {
    private val options = listOf(
        CfOption("a", "Alpha", group = "Greek"),
        CfOption("b", "Beta", group = "Greek"),
        CfOption("c", "Cyrillic", enabled = false),
    )

    private fun option(text: String) = rule.onNode(hasText(text) and hasAnyAncestor(isPopup()))

    @Test
    fun select() {
        var selected by mutableStateOf<String?>(null)
        setContent { CfSelect(options, selected, { selected = it }, label = "Letter") }
        val field = rule.onNodeWithText("Letter")
        field.performClick()
        option("Greek").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading))
        option("Cyrillic").assertIsNotEnabled()
        option("Beta").performClick()
        rule.onNode(isPopup()).assertDoesNotExist()
        assertEquals("b", selected)
        field.assertTextContains("Beta")
        field.performClick()
        option("Beta").assertIsSelected()
    }

    @Test
    fun selectOpensWithTheKeyboard() {
        setContent { CfSelect(options, "a", {}, label = "Letter") }
        // Also for the window of the menu.
        InstrumentationRegistry.getInstrumentation().setInTouchMode(false)
        rule.onNodeWithText("Letter").requestFocus().performKeyInput { pressKey(Key.Enter) }
        rule.onNode(isPopup()).assertExists()
        val menu = rule.onAllNodes(isRoot()).onLast()
        menu.performKeyInput { pressKey(Key.B) }
        option("Beta").assertIsFocused()
        menu.performKeyInput { pressKey(Key.MoveHome) }
        option("Alpha").assertIsFocused()
    }

    @Test
    fun disabledSelectDoesNotOpen() {
        setContent { CfSelect(options, "a", {}, label = "Letter", enabled = false) }
        rule.onNodeWithText("Letter").performClick()
        rule.onNode(isPopup()).assertDoesNotExist()
    }

    @Test
    fun comboboxFilters() {
        var selected by mutableStateOf<String?>(null)
        setContent { CfCombobox(options, selected, { selected = it }, label = "Letter", clearable = true) }
        val field = rule.onNodeWithText("Letter")
        field.performTextInput("bet")
        option("Beta").assertExists()
        option("Alpha").assertDoesNotExist()
        field.performImeAction()
        assertEquals("b", selected)
        field.assertTextContains("Beta")
        rule.onNodeWithContentDescription("Clear").performClick()
        rule.runOnIdle { assertEquals(null, selected) }
        rule.onNodeWithText("Beta").assertDoesNotExist()
    }

    @Test
    fun comboboxWithoutResults() {
        setContent { CfCombobox(options, null as String?, {}, label = "Letter") }
        rule.onNodeWithText("Letter").performTextInput("x")
        option("No results found").assertExists()
    }

    @Test
    fun comboboxShowsAValueFromOutside() {
        var selected by mutableStateOf<String?>("a")
        setContent { CfCombobox(options, selected, { selected = it }, label = "Letter") }
        val field = rule.onNodeWithText("Letter")
        field.assertTextContains("Alpha")
        rule.runOnIdle { selected = "b" }
        field.assertTextContains("Beta")
        rule.runOnIdle { selected = null }
        rule.onNodeWithText("Beta").assertDoesNotExist()
    }

    @Test
    fun comboboxWithSeveralValues() {
        var selected by mutableStateOf(setOf("a"))
        setContent { CfCombobox(options, selected, { selected = it }, label = "Letters") }
        val field = rule.onNodeWithText("Letters")
        field.performClick()
        option("Beta").performClick()
        assertEquals(setOf("a", "b"), selected)
        option("Alpha").performClick()
        assertEquals(setOf("b"), selected)
        field.requestFocus()
        field.performKeyInput { pressKey(Key.Backspace) }
        assertEquals(emptySet<String>(), selected)
    }

    @Test
    fun comboboxLoadsOptions() {
        var fails = false
        val load: suspend (String) -> List<CfOption<String>> = {
            delay(100)
            if (fails) error("Offline") else listOf(CfOption("t", "Tartu"))
        }
        setContent { CfCombobox(emptyList(), null as String?, {}, label = "City", loadOptions = load) }
        rule.mainClock.autoAdvance = false
        rule.onNodeWithText("City").performTextInput("T")
        rule.mainClock.advanceTimeBy(150)
        option("Loading").assertExists()
        rule.mainClock.advanceTimeBy(1000)
        option("Tartu").assertExists()
        fails = true
        rule.onNodeWithText("City").performTextInput("x")
        rule.mainClock.advanceTimeBy(1000)
        option("Could not load the options.").assertExists()
    }

    private fun tags(vararg initial: String, max: Int = 3): () -> List<String> {
        var values by mutableStateOf(initial.toList())
        setContent {
            CfTagsInput(
                values,
                { values = it },
                label = "Tags",
                max = max,
                validate = { if (it.length < 2) "Too short" else null },
            )
        }
        return { values }
    }

    @Test
    fun tagsAdd() {
        val values = tags("one")
        val field = rule.onNodeWithText("Tags")
        field.performTextInput("two")
        field.performImeAction()
        field.performTextInput("three, ")
        rule.runOnIdle { assertEquals(listOf("one", "two", "three"), values()) }
        field.performTextInput("four")
        field.performImeAction()
        rule.onNodeWithText("Up to 3", substring = true).assertExists()
    }

    @Test
    fun tagsRefuseWrongValues() {
        val values = tags("one")
        val field = rule.onNodeWithText("Tags")
        field.performTextInput("One")
        field.performImeAction()
        rule.onNodeWithText("One is already there", substring = true).assertExists()
        field.performTextClearance()
        field.performTextInput("x")
        field.performImeAction()
        rule.onNodeWithText("Too short", substring = true).assertExists()
        assertEquals(listOf("one"), values())
    }

    @Test
    fun tagsRemove() {
        val values = tags("one", "two", "three")
        val remove = rule.onNode(hasSetTextAction().not() and hasClickAction() and (hasContentDescription("Remove two") or hasText("two")))
        remove.performClick()
        assertEquals(listOf("one", "three"), values())
        rule.onNodeWithText("Tags").requestFocus().performKeyInput { pressKey(Key.Backspace) }
        rule.runOnIdle { assertEquals(listOf("one"), values()) }
    }
}
