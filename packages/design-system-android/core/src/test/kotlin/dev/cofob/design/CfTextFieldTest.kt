package dev.cofob.design

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.assertTouchHeightIsEqualTo
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import org.junit.Assert.assertEquals
import org.junit.Test
import org.robolectric.RuntimeEnvironment

class CfTextFieldTest(style: CfStyle) : StyleTest(style) {
    private val state = TextFieldState()
    private val field get() = rule.onNode(hasSetTextAction())

    @Test
    fun labelNamesTheFieldAndTakesTouch() {
        setContent { CfTextField(state, label = "Name") }
        field.assertTextContains("Name")
        field.performTouchInput { click(topLeft + Offset(40f, 20f)) }
        field.assertIsFocused().performTextInput("Ada")
        assertEquals("Ada", state.text.toString())
    }

    @Test
    fun requiredIsSpoken() {
        setContent { CfTextField(state, label = "Name", required = true) }
        field.assertTextContains("Name, required")
    }

    @Test
    fun errorReplacesTheHint() {
        setContent { CfTextField(state, label = "Website", hint = "Your site.", error = "Enter a full URL.") }
        field.assert(SemanticsMatcher.expectValue(SemanticsProperties.Error, "Enter a full URL."))
        rule.onNodeWithText("Enter a full URL.", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("Your site.", useUnmergedTree = true).assertDoesNotExist()
    }

    @Test
    fun hint() {
        setContent { CfTextField(state, label = "Website", hint = "Your site.") }
        field.assertTextContains("Your site.")
    }

    @Test
    fun maxLengthAndCounter() {
        setContent { CfTextField(state, label = "Title", maxLength = 5, showCount = true) }
        field.performTextInput("abcd")
        rule.onNodeWithContentDescription("1 character left", useUnmergedTree = true).assertExists()
        field.performTextInput("ef")
        assertEquals("abcde", state.text.toString())
        rule.onNodeWithText("5/5", useUnmergedTree = true).assertExists()
    }

    @Test
    fun buttonInTheField() {
        var added = 0
        setContent {
            Column {
                CfTextField(TextFieldState(), Modifier.testTag("plain"))
                CfTextField(
                    state,
                    Modifier.testTag("field"),
                    trailing = {
                        CfIconButton({ added++ }, "Add", size = CfIconButtonSize.Sm) { Icon(CfIcons.Check, contentDescription = null) }
                    },
                )
            }
        }
        val height = rule.onNodeWithTag("plain").getUnclippedBoundsInRoot().height
        rule.onNodeWithTag("field").assertHeightIsEqualTo(height)
        rule.onNodeWithContentDescription("Add").performClick()
        assertEquals(1, added)
    }

    @Test
    fun leadingAndTrailing() {
        setContent { CfTextField(state, label = "Price", leading = { Text("#") }, trailing = { Text("EUR") }) }
        rule.onNodeWithText("#", useUnmergedTree = true).assertExists()
        rule.onNodeWithText("EUR", useUnmergedTree = true).assertExists()
    }

    @Test
    fun disabled() {
        setContent { CfTextField(state, label = "Name", enabled = false) }
        rule.onNodeWithText("Name").assertIsNotEnabled()
    }

    @Test
    fun touchTargetWithoutLabelIs48dp() {
        setContent(CfDensity.Dense) { Column { CfTextField(state, size = CfSize.Sm) } }
        field.assertTouchHeightIsEqualTo(48.dp)
    }

    @Test
    fun growsWithTheFontScale() {
        RuntimeEnvironment.setFontScale(2f)
        setContent { CfTextField(state, label = "Name") }
        field.assertHeightIsAtLeast(84.dp)
    }
}
