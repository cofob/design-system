package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.test.junit4.v2.createComposeRule
import org.junit.Rule
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters

/** Runs each test in both styles. */
@RunWith(ParameterizedRobolectricTestRunner::class)
abstract class StyleTest(protected val style: CfStyle) {
    @get:Rule
    val rule = createComposeRule()

    protected fun setContent(density: CfDensity = CfDensity.Comfortable, content: @Composable () -> Unit) {
        rule.setContentWithKeyboard { CofobTheme(style, CfColorMode.Light, density, content = content) }
    }

    companion object {
        @JvmStatic
        @Parameters(name = "{0}")
        fun styles() = listOf(CfStyle.Cofob, CfStyle.System)
    }
}

/** Buttons and switches take the focus only while the device is not in touch mode. */
fun ComposeContentTestRule.setContentWithKeyboard(content: @Composable () -> Unit) {
    lateinit var inputMode: InputModeManager
    setContent {
        inputMode = LocalInputModeManager.current
        content()
    }
    runOnIdle { inputMode.requestInputMode(InputMode.Keyboard) }
}
