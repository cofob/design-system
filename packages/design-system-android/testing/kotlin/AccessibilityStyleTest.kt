package dev.cofob.design

import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onLast
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityCheckOptions
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityChecker
import com.github.takahirom.roborazzi.checkRoboAccessibility
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityCheckPreset
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityViewCheckResult
import com.google.android.apps.common.testing.accessibility.framework.checks.TextContrastCheck
import java.util.Locale
import java.util.concurrent.TimeUnit
import org.hamcrest.Description
import org.hamcrest.TypeSafeMatcher
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters
import org.robolectric.shadows.ShadowLooper

/** Checks names, touch targets, and text contrast with the Accessibility Test Framework. */
@OptIn(ExperimentalRoborazziApi::class)
@RunWith(ParameterizedRobolectricTestRunner::class)
abstract class AccessibilityStyleTest(
    private val style: CfStyle,
    private val colorMode: CfColorMode,
    private val density: CfDensity,
) {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    protected fun check(content: @Composable () -> Unit) {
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
        // Draws a new window.
        ShadowLooper.idleMainLooper(100, TimeUnit.MILLISECONDS)
        // The last root is the open dialog or menu.
        rule.onAllNodes(isRoot()).onLast().checkRoboAccessibility(
            RoborazziATFAccessibilityCheckOptions(
                RoborazziATFAccessibilityChecker(AccessibilityCheckPreset.LATEST, suppressions = borderAsText),
                failureLevel = RoborazziATFAccessibilityChecker.CheckLevel.Warning,
            ),
        )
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
