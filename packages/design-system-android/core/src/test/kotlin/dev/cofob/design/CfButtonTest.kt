package dev.cofob.design

import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTouchHeightIsEqualTo
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Test
import org.robolectric.RuntimeEnvironment

@OptIn(ExperimentalTestApi::class)
class CfButtonTest(style: CfStyle) : StyleTest(style) {
    private var clicks = 0
    private val button get() = rule.onNodeWithText("Save")

    @Test
    fun click() {
        setContent { CfButton(onClick = { clicks++ }) { Text("Save") } }
        button
            .assertHasClickAction()
            .assertIsEnabled()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .performClick()
        assertEquals(1, clicks)
    }

    @Test
    fun keyboard() {
        setContent { CfButton(onClick = { clicks++ }) { Text("Save") } }
        button.requestFocus()
        button.performKeyInput {
            pressKey(Key.Enter)
            pressKey(Key.Spacebar)
        }
        assertEquals(2, clicks)
    }

    @Test
    fun disabled() {
        setContent { CfButton(onClick = { clicks++ }, enabled = false) { Text("Save") } }
        button.assertIsNotEnabled().performClick()
        assertEquals(0, clicks)
    }

    @Test
    fun loadingIgnoresClicksAndKeepsFocus() {
        var loading by mutableStateOf(false)
        setContent { CfButton(onClick = { clicks++ }, loading = loading) { Text("Save") } }
        button.requestFocus()
        loading = true
        button
            .assertIsFocused()
            .assertIsNotEnabled()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "Loading"))
            .performKeyInput { pressKey(Key.Enter) }
        button.performClick()
        assertEquals(0, clicks)
    }

    @Test
    fun touchTargetIs48dpAtEveryDensity() {
        var density by mutableStateOf(CfDensity.Comfortable)
        rule.setContent {
            CofobTheme(style, CfColorMode.Light, density) { CfButton(onClick = {}, size = CfSize.Sm) { Text("i") } }
        }
        CfDensity.entries.forEach {
            density = it
            rule.onNodeWithText("i").assertTouchHeightIsEqualTo(48.dp)
        }
    }

    @Test
    fun growsWithTheFontScale() {
        RuntimeEnvironment.setFontScale(2f)
        setContent { CfButton(onClick = {}) { Text("Save the changes to the document and publish it now") } }
        rule.onNodeWithText("Save", substring = true).assertHeightIsAtLeast(80.dp)
    }

    @Test
    fun textNextToTheLabelIsNotCut() {
        setContent(CfDensity.Dense) { CfButton(onClick = {}, trailing = { Text("12") }) { Text("Star") } }
        val (label, count) = listOf("Star", "12").map {
            rule.onNodeWithText(it, useUnmergedTree = true).getUnclippedBoundsInRoot()
        }
        assertEquals(label.top, count.top)
        assertEquals(label.bottom, count.bottom)
    }
}
