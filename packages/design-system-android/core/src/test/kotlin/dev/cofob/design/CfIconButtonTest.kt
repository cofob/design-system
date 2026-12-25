package dev.cofob.design

import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.isPopup
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performMouseInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.up
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import androidx.compose.ui.unit.width
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfIconButtonTest(style: CfStyle) : StyleTest(style) {
    private var clicks = 0

    @Test
    fun clickAndKeyboard() {
        setContent { CfIconButton(onClick = { clicks++ }, label = "Add") { Text("+") } }
        val button = rule.onNodeWithContentDescription("Add")
        button.assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)).performClick()
        button.requestFocus()
        button.performKeyInput { pressKey(Key.Enter) }
        assertEquals(2, clicks)
    }

    @Test
    fun touchTarget() {
        setContent {
            Row {
                CfIconButtonSize.entries.forEach { CfIconButton(onClick = {}, label = it.name, size = it) { Text("+") } }
            }
        }
        CfIconButtonSize.entries.forEach {
            val target = rule.onNodeWithContentDescription(it.name).fetchSemanticsNode().touchBoundsInRoot
            with(rule.density) { assertTrue("$it $target", minOf(target.width, target.height) >= 48.dp.toPx() - 1) }
        }
    }

    @Test
    fun badgeIsPartOfTheName() {
        setContent {
            Row {
                CfIconButton(onClick = {}, label = "Inbox", badge = 120) { Text("I") }
                CfIconButton(onClick = {}, label = "Bell", badge = 3, badgeLabel = "3 unread") { Text("B") }
                CfIconButton(onClick = {}, label = "Chat", badge = 0) { Text("C") }
                CfIconButton(onClick = {}, label = "News", dot = true) { Text("N") }
            }
        }
        listOf("Inbox, 99+", "Bell, 3 unread", "Chat", "News").forEach {
            rule.onNodeWithContentDescription(it).assertExists()
        }
    }

    @Test
    fun loading() {
        setContent { CfIconButton(onClick = { clicks++ }, label = "Refresh", loading = true) { Text("R") } }
        rule.mainClock.autoAdvance = false
        rule.onNodeWithContentDescription("Refresh").assertIsNotEnabled().performClick()
        assertEquals(0, clicks)
    }

    @Test
    fun tooltip() {
        // In touch mode, the button does not get the focus at the start.
        rule.setContent {
            CofobTheme(style) { CfIconButton(onClick = { clicks++ }, label = "Delete", tooltip = true) { Text("D") } }
        }
        val button = rule.onNodeWithContentDescription("Delete")
        rule.onNode(isPopup()).assertDoesNotExist()
        button.performMouseInput { enter(center) }
        rule.waitForIdle()
        rule.mainClock.advanceTimeBy(1100)
        rule.onNode(isPopup()).assertExists()
        button.performMouseInput { exit() }
        rule.onNode(isPopup()).assertDoesNotExist()
        button.performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(1000)
        rule.onNode(isPopup()).assertExists()
        button.performTouchInput { up() }
        rule.onNode(isPopup()).assertDoesNotExist()
        assertEquals("A long press is not a click", 0, clicks)
        button.performTouchInput { click() }
        assertEquals(1, clicks)
    }

    @Test
    fun tooltipOnKeyboardFocus() {
        setContent { CfIconButton(onClick = {}, label = "Delete", tooltip = true) { Text("D") } }
        rule.onNodeWithContentDescription("Delete").requestFocus()
        rule.onNode(isPopup()).assertExists()
    }

    @Test
    fun attachedGroup() {
        setContent {
            CfButtonGroup(
                "History",
                { CfButton(onClick = { clicks++ }) { Text("Undo") } },
                { CfButton(onClick = {}) { Text("Go") } },
                attached = true,
            )
        }
        rule.onNodeWithContentDescription("History").assertExists()
        val undo = rule.onNodeWithText("Undo").performClick().getUnclippedBoundsInRoot()
        val go = rule.onNodeWithText("Go").getUnclippedBoundsInRoot()
        assertTrue("$undo $go", (go.left - undo.right).value in -1.5f..3f)
        assertTrue("$go", go.width >= 47.5.dp)
        assertEquals(1, clicks)
    }
}
