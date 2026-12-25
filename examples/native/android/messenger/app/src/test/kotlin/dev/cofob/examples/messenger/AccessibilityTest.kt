package dev.cofob.examples.messenger

import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityCheckOptions
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityChecker
import com.github.takahirom.roborazzi.checkRoboAccessibility
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityCheckPreset
import dev.cofob.design.CfColorMode
import org.junit.Test
import org.robolectric.shadows.ShadowLooper
import java.util.concurrent.TimeUnit

/** Checks names, touch targets, and contrast with the Accessibility Test Framework. */
@OptIn(ExperimentalRoborazziApi::class)
class AccessibilityTest : AppTest() {
    private fun check() {
        rule.waitForIdle()
        // Draws a new window.
        ShadowLooper.idleMainLooper(100, TimeUnit.MILLISECONDS)
        // The last root is the open drawer.
        rule.onAllNodes(isRoot()).onLast().checkRoboAccessibility(
            RoborazziATFAccessibilityCheckOptions(
                RoborazziATFAccessibilityChecker(AccessibilityCheckPreset.LATEST),
                failureLevel = RoborazziATFAccessibilityChecker.CheckLevel.Warning,
            ),
        )
    }

    private fun checkScreens(mode: CfColorMode) {
        start { it.copy(colorMode = mode) }
        check()
        rule.onNodeWithText("Ridge walk").performClick()
        check()
        rule.onNodeWithContentDescription("Information").performClick()
        check()
    }

    @Test
    fun light() = checkScreens(CfColorMode.Light)

    @Test
    fun dark() = checkScreens(CfColorMode.Dark)
}
