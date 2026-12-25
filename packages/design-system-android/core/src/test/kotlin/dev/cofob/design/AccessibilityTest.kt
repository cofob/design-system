package dev.cofob.design

import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityCheckOptions
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityChecker
import com.github.takahirom.roborazzi.checkRoboAccessibility
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityCheckPreset
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityViewCheckResult
import com.google.android.apps.common.testing.accessibility.framework.checks.TextContrastCheck
import java.util.Locale
import org.hamcrest.Description
import org.hamcrest.TypeSafeMatcher
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters

/** Checks names, touch targets, and text contrast with the Accessibility Test Framework. */
@OptIn(ExperimentalRoborazziApi::class)
@RunWith(ParameterizedRobolectricTestRunner::class)
class AccessibilityTest(private val style: CfStyle, private val colorMode: CfColorMode, private val density: CfDensity) {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private fun check(content: @Composable () -> Unit) {
        rule.setContent {
            CofobTheme(style, colorMode, density) {
                Column(
                    Modifier.background(CofobTheme.colors.canvas).padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    content()
                }
            }
        }
        rule.onRoot().checkRoboAccessibility(
            RoborazziATFAccessibilityCheckOptions(
                RoborazziATFAccessibilityChecker(AccessibilityCheckPreset.LATEST, suppressions = borderAsText),
                failureLevel = RoborazziATFAccessibilityChecker.CheckLevel.Warning,
            ),
        )
    }

    @Test
    fun button() = check {
        CfButtonVariant.entries.forEach { variant ->
            CfSize.entries.forEach { size -> CfButton(onClick = {}, variant = variant, size = size) { Text("$variant $size") } }
        }
    }

    @Test
    fun textField() = check {
        CfSize.entries.forEach { CfTextField(TextFieldState("text"), label = "Label $it", size = it, hint = "Hint $it") }
        CfTextField(TextFieldState(), label = "Error", error = "Message", placeholder = "Placeholder")
    }

    @Test
    fun switch() = check {
        CfSize.entries.forEach { CfSwitch(it == CfSize.Md, {}, label = "Label $it", size = it, description = "Text $it") }
        CfSwitch(false, {}, label = "Error", error = "Message")
    }

    /** Proves that the checks run. */
    @Test
    fun lowContrastFails() {
        val problem = assertThrows(RuntimeException::class.java) {
            check { Text("Text", color = CofobTheme.colors.border) }
        }
        assertTrue(problem.message.orEmpty(), "contrast" in problem.message.orEmpty())
    }

    companion object {
        /** In a Material field, the check takes the border for the text, because the border has more pixels. */
        private val borderAsText = object : TypeSafeMatcher<AccessibilityViewCheckResult>() {
            override fun matchesSafely(result: AccessibilityViewCheckResult) =
                result.accessibilityHierarchyCheck == TextContrastCheck::class.java &&
                    "foreground color of #A1A1AA" in result.getMessage(Locale.ENGLISH)

            override fun describeTo(description: Description) {
                description.appendText("the light border")
            }
        }

        @JvmStatic
        @Parameters(name = "{0} {1} {2}")
        fun themes() = listOf(CfStyle.Cofob, CfStyle.System).flatMap { style ->
            listOf(CfColorMode.Light, CfColorMode.Dark).flatMap { mode ->
                CfDensity.entries.map { arrayOf(style, mode, it) }
            }
        }
    }
}
