package dev.cofob.design

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.isToggleable
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.unit.dp
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfSwitchTest(style: CfStyle) : StyleTest(style) {
    private var checked by mutableStateOf(false)
    private val switch get() = rule.onNode(isToggleable())

    @Test
    fun click() {
        setContent { CfSwitch(checked, { checked = it }, label = "Daily backup", description = "Runs at 03:00.") }
        switch
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Switch))
            .assertTextContains("Daily backup")
            .assertTextContains("Runs at 03:00.")
            .assertIsOff()
        rule.onNodeWithText("Daily backup", useUnmergedTree = true).performClick()
        switch.assertIsOn()
    }

    @Test
    fun keyboard() {
        setContent { CfSwitch(checked, { checked = it }, label = "Daily backup") }
        switch.requestFocus()
        switch.performKeyInput { pressKey(Key.Spacebar) }
        switch.assertIsOn()
        switch.performKeyInput { pressKey(Key.Enter) }
        switch.assertIsOff()
    }

    @Test
    fun disabled() {
        setContent { CfSwitch(checked, { checked = it }, label = "Daily backup", enabled = false) }
        switch.assertIsNotEnabled().performClick()
        switch.assertIsOff()
    }

    @Test
    fun error() {
        setContent { CfSwitch(checked, { checked = it }, label = "Daily backup", error = "Connect a disk.") }
        switch.assert(SemanticsMatcher.expectValue(SemanticsProperties.Error, "Connect a disk."))
        rule.onNodeWithText("Connect a disk.").assertExists()
    }

    @Test
    fun touchTargetIs48dpAtEveryDensity() {
        var density by mutableStateOf(CfDensity.Comfortable)
        rule.setContent {
            CofobTheme(style, CfColorMode.Light, density) {
                CfSwitch(checked, { checked = it }, label = "Daily backup", size = CfSize.Sm)
            }
        }
        CfDensity.entries.forEach {
            density = it
            switch.assertHeightIsAtLeast(48.dp)
        }
    }
}
