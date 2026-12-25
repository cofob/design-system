package dev.cofob.design

import androidx.compose.material3.Icon
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertContentDescriptionContains
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.click
import androidx.compose.ui.test.doubleClick
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfChoiceTest(style: CfStyle) : StyleTest(style) {
    private val options = listOf(CfOption("a", "Alpha"), CfOption("b", "Beta"), CfOption("c", "Gamma", enabled = false))

    @Test
    fun checkbox() {
        var checked by mutableStateOf(false)
        setContent { CfCheckbox(checked, { checked = it }, label = "Terms", error = "Accept the terms.") }
        val box = rule.onNodeWithText("Terms")
        box
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Checkbox))
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Error, "Accept the terms."))
            .assertHeightIsAtLeast(48.dp)
            .performClick()
            .assertIsOn()
        box.requestFocus().performKeyInput { pressKey(Key.Spacebar) }.assertIsOff()
    }

    @Test
    fun indeterminateTurnsOn() {
        val changes = mutableListOf<Boolean>()
        setContent { CfCheckbox(false, { changes += it }, label = "All", indeterminate = true) }
        rule.onNodeWithText("All")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.ToggleableState, ToggleableState.Indeterminate))
            .performClick()
        assertEquals(listOf(true), changes)
    }

    @Test
    fun checkboxGroup() {
        var selected by mutableStateOf(setOf("a"))
        setContent { CfCheckboxGroup(options, selected, { selected = it }, label = "Letters", minColumnWidth = 100.dp) }
        rule.onNodeWithText("Alpha").assertIsOn().performClick().assertIsOff()
        rule.onNodeWithText("Beta").performClick()
        rule.onNodeWithText("Gamma").assertIsNotEnabled().performClick()
        assertEquals(setOf("b"), selected)
    }

    @Test
    fun radioGroup() {
        var selected by mutableStateOf<String?>(null)
        setContent { CfRadioGroup(options, selected, { selected = it }, label = "Letters") }
        rule.onNodeWithText("Beta")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.RadioButton))
            .assertIsNotSelected()
            .performClick()
            .assertIsSelected()
        rule.onNodeWithText("Alpha").requestFocus().performKeyInput { pressKey(Key.Enter) }.assertIsSelected()
        rule.onNodeWithText("Gamma").assertIsNotEnabled()
        assertEquals("a", selected)
    }

    @Test
    fun disabledGroup() {
        setContent { CfRadioGroup(options, "a", {}, label = "Letters", enabled = false) }
        rule.onNodeWithText("Alpha").assertIsNotEnabled()
    }

    @Test
    fun segmentedControl() {
        var selected by mutableStateOf("a")
        setContent { CfSegmentedControl(options, selected, { selected = it }, label = "View", labelHidden = true) }
        rule.onNodeWithContentDescription("View").assertExists()
        rule.onNodeWithText("Alpha").assertIsSelected()
        rule.onNodeWithText("Beta").performClick().assertIsSelected()
        rule.onNodeWithText("Gamma").assertIsNotEnabled()
        assertEquals("b", selected)
    }

    private fun toggles(multiple: Boolean): () -> Set<String> {
        var selected by mutableStateOf(setOf("a"))
        setContent { CfToggleGroup(options, selected, { selected = it }, label = "Tags", multiple = multiple) }
        return { selected }
    }

    @Test
    fun toggleGroupWithOneOption() {
        val selected = toggles(multiple = false)
        rule.onNodeWithText("Beta").performClick()
        assertEquals(setOf("b"), selected())
        rule.onNodeWithText("Beta").assertIsOn().performClick()
        assertEquals(emptySet<String>(), selected())
    }

    @Test
    fun toggleGroupWithSeveralOptions() {
        val selected = toggles(multiple = true)
        rule.onNodeWithText("Beta").performClick()
        assertEquals(setOf("a", "b"), selected())
    }

    @Test
    fun listbox() {
        var selected by mutableStateOf(emptySet<String>())
        val opened = mutableListOf<String>()
        val items = listOf(CfListboxItem("a", "Alpha"), CfListboxItem("b", "Beta"), CfListboxItem("c", "Gamma", enabled = false))
        setContent { CfListbox(items, selected, { selected = it }, label = "Letters", multiple = true, onOpen = { opened += it }) }
        rule.onNodeWithText("Alpha").assertHeightIsAtLeast(48.dp).performTouchInput { click() }
        rule.mainClock.advanceTimeBy(1000)
        rule.onNodeWithText("Beta").requestFocus().performKeyInput { pressKey(Key.Spacebar) }
        rule.mainClock.advanceTimeBy(1000)
        assertEquals(setOf("a", "b"), selected)
        rule.onNodeWithText("Beta").performKeyInput { pressKey(Key.Enter) }
        rule.onNodeWithText("Alpha").performTouchInput { doubleClick() }
        assertEquals(listOf("b", "a"), opened)
        rule.onNodeWithText("Gamma").assertIsNotEnabled()
    }

    @Test
    fun avatarInAnOption() {
        setContent {
            val avatar = CfListboxItem("a", "Alpha", leading = {
                CfAvatar("Ada", Modifier.testTag("avatar"), ColorPainter(Color.Red), contentDescription = null)
            })
            CfListbox(listOf(avatar), emptySet(), {}, label = "Letters")
        }
        rule.onNodeWithTag("avatar", useUnmergedTree = true).assertHeightIsEqualTo(40.dp).assertWidthIsEqualTo(40.dp)
    }

    @Test
    fun listboxMenuAndIcon() {
        val chosen = mutableListOf<String>()
        val items = listOf(
            CfListboxItem("a", "Alpha", meta = "09:41", metaIcon = { Icon(CfIcons.Check, contentDescription = "Sent") }),
            CfListboxItem("b", "Beta"),
        )
        setContent {
            CfListbox(
                items,
                emptySet(),
                {},
                label = "Letters",
                menu = { listOf(CfMenuItem("pin", "Pin $it")) },
                onMenuSelect = { value, item -> chosen += "$value ${item.id}" },
            )
        }
        rule.onNodeWithText("Alpha").assertContentDescriptionContains("Sent")
        rule.onNodeWithText("Beta").performTouchInput { longClick() }
        rule.onNodeWithText("Pin a").assertDoesNotExist()
        rule.onNodeWithText("Pin b").performClick()
        rule.onNodeWithText("Alpha").requestFocus().performKeyInput { pressKey(Key.Menu) }
        rule.onNodeWithText("Pin a").performClick()
        rule.onNodeWithText("Beta").performSemanticsAction(SemanticsActions.OnLongClick)
        rule.onNodeWithText("Pin b").performClick()
        assertEquals(listOf("b pin", "a pin", "b pin"), chosen)
    }
}
