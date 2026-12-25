package dev.cofob.design

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isDialog
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextClearance
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.swipe
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import java.time.LocalTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfPickerFieldsTest(style: CfStyle) : StyleTest(style) {
    @Test
    fun slider() {
        var value by mutableFloatStateOf(40f)
        val commits = mutableListOf<Float>()
        setContent {
            CfSlider(value, { value = it }, label = "Volume", step = 10f, formatValue = { "${it.toInt()}%" }) {
                commits += it
            }
        }
        val slider = rule.onNodeWithContentDescription("Volume")
        slider
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "40%"))
            .assertHeightIsAtLeast(44.dp).setProgress(72f)
        rule.runOnIdle { assertEquals(70f, value) }
        slider.requestFocus().performKeyInput { pressKey(Key.DirectionRight) }
        rule.runOnIdle { assertEquals(80f, value) }
        slider.performTouchInput { swipe(center, centerLeft - Offset(50f, 0f)) }
        rule.runOnIdle { assertEquals(0f, value) }
        assertEquals(0f, commits.last())
    }

    @Test
    fun sliderStepsHaveNoBinaryErrors() {
        var value by mutableFloatStateOf(0f)
        setContent { CfSlider(value, { value = it }, label = "Balance", valueRange = -1f..1f, step = 0.1f) }
        rule.onNodeWithContentDescription("Balance").setProgress(0.31f)
        rule.onNodeWithContentDescription("Balance")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "0.3"))
    }

    @Test
    fun date() {
        var value by mutableStateOf<LocalDate?>(LocalDate.of(2026, 8, 10))
        val min = LocalDate.of(2026, 8, 3)
        setContent { CfDateField(value, { value = it }, label = "Day", min = min, clearable = true) }
        val field = rule.onNodeWithText("Day")
        field.assertTextContains("Aug 10, 2026")
        field.performClick()
        rule.onNode(hasText("August 2, 2026", substring = true) and hasClickAction()).assertIsNotEnabled()
        rule.onNode(hasText("August 12, 2026", substring = true) and hasClickAction()).performClick()
        rule.onNodeWithText("OK").performClick()
        rule.runOnIdle { assertEquals(LocalDate.of(2026, 8, 12), value) }
        rule.onNode(isDialog()).assertDoesNotExist()
        rule.onNodeWithContentDescription("Clear").performTouchInput { click() }
        rule.runOnIdle { assertEquals(null, value) }
        rule.onNode(isDialog()).assertDoesNotExist()
    }

    @Test
    fun dateOpensWithTheKeyboard() {
        setContent { CfDateField(null, {}, label = "Day") }
        rule.onNodeWithText("Day").requestFocus().performKeyInput { pressKey(Key.Enter) }
        rule.onNode(isDialog()).assertExists()
        rule.onNodeWithText("Cancel").performClick()
        rule.onNode(isDialog()).assertDoesNotExist()
    }

    @Test
    fun time() {
        var value by mutableStateOf<LocalTime?>(LocalTime.of(9, 37))
        setContent { CfTimeField(value, { value = it }, label = "Time", step = 15) }
        rule.onNodeWithText("Time").performClick()
        rule.onNodeWithText("OK").performClick()
        rule.runOnIdle { assertEquals("the nearest step", LocalTime.of(9, 30), value) }
        rule.onNode(isDialog()).assertDoesNotExist()
    }

    @Test
    fun timeOutsideTheLimits() {
        setContent {
            CfTimeField(LocalTime.of(7, 0), {}, label = "Time", min = LocalTime.of(9, 0), max = LocalTime.of(17, 0))
        }
        rule.onNodeWithText("Time").performClick()
        rule.onNodeWithText("From", substring = true).assertExists()
        rule.onNodeWithText("OK").assertIsNotEnabled()
    }

    @Test
    fun disabledPickerDoesNotOpen() {
        setContent { CfDateField(null, {}, label = "Day", enabled = false) }
        rule.onNodeWithText("Day").performTouchInput { click() }
        rule.onNode(isDialog()).assertDoesNotExist()
    }

    @Test
    fun colorText() {
        var value by mutableStateOf<Color?>(Color(0xFF0EA5E9))
        val commits = mutableListOf<Color?>()
        setContent { CfColorField(value, { value = it }, label = "Accent", onValueCommit = { commits += it }) }
        val field = rule.onNodeWithText("Accent")
        field.assertTextContains("#0ea5e9")
        field.performTextReplacement("F00")
        field.performImeAction()
        field.assertTextContains("#ff0000")
        field.performTextReplacement("red")
        field.performImeAction()
        field.assertTextContains("#ff0000")
        assertEquals(listOf<Color?>(Color.Red), commits)
        field.performTextClearance()
        field.performImeAction()
        rule.runOnIdle { assertEquals(null, value) }
    }

    @Test
    fun colorPicker() {
        var value by mutableStateOf<Color?>(Color.Red)
        setContent { CfColorField(value, { value = it }, label = "Accent") }
        rule.onNodeWithContentDescription("Color picker").performClick()
        rule.onNodeWithContentDescription("Brightness").setProgress(0f)
        rule.runOnIdle { assertEquals("#000000", formatHexColor(value!!)) }
        // Black keeps the hue of the sliders.
        rule.onNodeWithContentDescription("Hue").setProgress(120f)
        rule.onNodeWithContentDescription("Brightness").setProgress(100f)
        rule.runOnIdle { assertEquals("#00ff00", formatHexColor(value!!)) }
    }
}

private fun SemanticsNodeInteraction.setProgress(value: Float) {
    performSemanticsAction(SemanticsActions.SetProgress) { action -> assertTrue(action(value)) }
}
