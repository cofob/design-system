package dev.cofob.design

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.down
import androidx.compose.ui.test.moveBy
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.up
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfNumberFieldTest(style: CfStyle) : StyleTest(style) {
    private var value by mutableStateOf<Double?>(2.0)
    private val commits = mutableListOf<Double?>()

    private fun field(
        min: Double? = null,
        max: Double? = null,
        calculate: Boolean = false,
        scrub: Boolean = false,
        mixed: Boolean = false,
    ) {
        setContent {
            CfNumberField(
                value,
                { value = it },
                label = "Guests",
                min = min,
                max = max,
                calculate = calculate,
                scrub = scrub,
                mixed = mixed && value == 2.0,
                onValueCommit = { commits += it },
            )
        }
    }

    private val input get() = rule.onNodeWithText("Guests")

    @Test
    fun steps() {
        field(min = 1.0, max = 3.0)
        rule.onNodeWithContentDescription("Increase").performClick().assertIsNotEnabled()
        input.assertTextContains("3")
        repeat(2) { rule.onNodeWithContentDescription("Decrease").performClick() }
        rule.onNodeWithContentDescription("Decrease").assertIsNotEnabled()
        assertEquals(listOf(3.0, 2.0, 1.0), commits)
    }

    @Test
    fun typing() {
        field(max = 20.0)
        input.performTextReplacement("12")
        rule.runOnIdle { assertEquals(12.0, value) }
        input.performTextReplacement("50")
        rule.runOnIdle { assertEquals("not in the limits", 12.0, value) }
        input.performImeAction()
        rule.runOnIdle { assertEquals(20.0, value) }
        input.assertTextContains("20")
        assertEquals(listOf<Double?>(20.0), commits)
        input.performTextInput("x")
        input.assertTextContains("20")
        input.performTextClearance()
        rule.runOnIdle { assertEquals(null, value) }
    }

    @Test
    fun arrowKeys() {
        field()
        input.requestFocus()
        input.performKeyInput { pressKey(Key.DirectionUp) }
        rule.runOnIdle { assertEquals(3.0, value) }
        input.performKeyInput { withKeyDown(Key.ShiftLeft) { pressKey(Key.DirectionDown) } }
        rule.runOnIdle { assertEquals(-7.0, value) }
    }

    @Test
    fun calculation() {
        field(calculate = true)
        input.performTextReplacement("(2+3)*4")
        rule.runOnIdle { assertEquals(2.0, value) }
        input.performImeAction()
        rule.runOnIdle { assertEquals(20.0, value) }
        input.performTextReplacement("2+")
        input.performImeAction()
        input.assertTextContains("20")
    }

    @Test
    fun scrub() {
        field(scrub = true)
        rule.onNodeWithText("Guests", useUnmergedTree = true).performTouchInput {
            down(center)
            repeat(20) { moveBy(Offset(4.dp.toPx(), 0f)) }
            up()
        }
        rule.runOnIdle { assertTrue("$value", value!! > 10) }
        assertEquals(listOf(value), commits)
    }

    @Test
    fun mixedValues() {
        field(mixed = true)
        rule.onNodeWithText("Different values", substring = true, useUnmergedTree = true).assertExists()
        rule.onNodeWithContentDescription("Increase").performClick()
        input.assertTextContains("3")
    }

    @Test
    fun valueFromTheApp() {
        field()
        rule.runOnIdle { value = 7.5 }
        input.assertTextContains("7.5")
        assertTrue(commits.isEmpty())
    }
}
