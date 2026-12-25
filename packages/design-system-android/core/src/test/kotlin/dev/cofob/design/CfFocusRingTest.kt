package dev.cofob.design

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfColors
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** The ring is outside the control, so a parent can cut it off. */
@RunWith(RobolectricTestRunner::class)
class CfFocusRingTest {
    @get:Rule
    val rule = createComposeRule()

    /** The rows of the image with a ring pixel in the middle column. */
    private fun ringRows(): List<Int> {
        val pixels = rule.onNodeWithTag("area").captureToImage().toPixelMap()
        return (0 until pixels.height).filter { pixels[pixels.width / 2, it] == CfColors.Light.focus }
    }

    private fun content(scroll: ScrollState = ScrollState(0), control: @Composable () -> Unit) {
        rule.setContentWithKeyboard {
            CofobTheme(colorMode = CfColorMode.Light) {
                Column(Modifier.testTag("area").width(200.dp).height(200.dp).background(Color.White).verticalScroll(scroll)) {
                    Spacer(Modifier.height(400.dp))
                    Column(Modifier.padding(horizontal = 16.dp)) { control() }
                    Spacer(Modifier.height(400.dp))
                }
            }
        }
    }

    private fun assertWholeRing(node: SemanticsNodeInteraction) {
        node.requestFocus()
        rule.waitForIdle()
        // Two lines of 3 dp, at 2 px for each dp.
        val rows = ringRows()
        assertEquals("$rows", 12, rows.size)
        assertEquals("$rows", 2, rows.count { it - 1 !in rows })
    }

    @Test
    fun button() {
        content { CfButton(onClick = {}, Modifier.width(168.dp)) { Text("Save") } }
        assertWholeRing(rule.onNodeWithText("Save"))
    }

    @Test
    fun loadingButton() {
        content { CfButton(onClick = {}, Modifier.width(168.dp), loading = true) { Text("Save") } }
        assertWholeRing(rule.onNodeWithText("Save"))
    }

    @Test
    fun textField() {
        content { CfTextField(TextFieldState(), label = "Name") }
        assertWholeRing(rule.onNode(hasSetTextAction()))
    }
}
