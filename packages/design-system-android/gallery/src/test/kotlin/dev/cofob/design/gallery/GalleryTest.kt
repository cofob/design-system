package dev.cofob.design.gallery

import android.view.KeyEvent
import android.view.View
import androidx.activity.ComponentActivity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.isHeading
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.pressKey
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityCheckOptions
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityChecker
import com.github.takahirom.roborazzi.captureRoboImage
import com.github.takahirom.roborazzi.captureScreenRoboImage
import com.github.takahirom.roborazzi.checkRoboAccessibility
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityCheckPreset
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityViewCheckResult
import com.google.android.apps.common.testing.accessibility.framework.checks.DuplicateSpeakableTextCheck
import com.google.android.apps.common.testing.accessibility.framework.checks.LinkPurposeUnclearCheck
import com.google.android.apps.common.testing.accessibility.framework.checks.TextContrastCheck
import com.google.android.apps.common.testing.accessibility.framework.uielement.ViewHierarchyElement
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CofobTheme
import org.hamcrest.Description
import org.hamcrest.TypeSafeMatcher
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowLooper
import org.robolectric.util.ReflectionHelpers
import org.robolectric.util.ReflectionHelpers.ClassParameter
import java.util.concurrent.TimeUnit

/** The app around the examples: the pages of the documentation, the navigation, the search, and the theme. */
@OptIn(ExperimentalTestApi::class, ExperimentalRoborazziApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w411dp-h891dp-xhdpi")
class GalleryTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val opened = mutableListOf<String>()

    private fun start(page: String? = null, docs: Docs? = testDocs, mode: CfColorMode = CfColorMode.Light) {
        val theme = ThemeChoice(system = false, mode, CfDensity.Comfortable)
        rule.setContent { CofobTheme(theme.style, theme.mode, theme.density) { Gallery(docs, page, theme) { opened += it } } }
    }

    private fun title(name: String) = rule.onNode(hasText(name) and isHeading())

    private fun link(name: String) = rule.onNode(hasText(name) and !SemanticsMatcher.keyIsDefined(SemanticsProperties.Selected))

    /** The search field is the only one with the focus. */
    private val searchField get() = rule.onNode(hasSetTextAction() and isFocused())

    @Test
    fun linksAndBack() {
        start()
        rule.onNodeWithText("Components for Android.").assertIsDisplayed()
        link("Button").performClick()
        title("Button").assertIsDisplayed()
        rule.onNodeWithText("IconButton for an icon without text").assertIsDisplayed()
        rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }
        rule.onNodeWithText("Components for Android.").assertIsDisplayed()
        assertEquals(listOf("Button", "Start"), opened)
    }

    @Test
    fun menuOnAPhone() {
        start("Rules")
        rule.onNodeWithText("Installation").assertIsNotDisplayed()
        rule.onNodeWithContentDescription("Pages").performClick()
        rule.onNodeWithText("Installation").performClick()
        title("Installation").assertIsDisplayed()
    }

    @Test
    @Config(qualifiers = "w1280dp-h800dp-xhdpi")
    fun listBesideThePageOnATablet() {
        start("TabNav")
        rule.onAllNodesWithText("TabNav").onFirst().assertIsDisplayed().assertIsSelected()
        title("TabNav").assertIsDisplayed()
    }

    @Test
    fun searchWithTheKeyboard() {
        start()
        val event = KeyEvent(0, 0, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_K, 0, KeyEvent.META_CTRL_ON)
        // Robolectric does not do this step of the system, which follows a key that no view uses.
        rule.runOnUiThread {
            val root = rule.activity.window.decorView
            ReflectionHelpers.callInstanceMethod<View>(root, "dispatchUnhandledKeyEvent", ClassParameter.from(KeyEvent::class.java, event))
        }
        searchField.performTextInput("modal wind")
        searchField.performKeyInput { pressKey(Key.Enter) }
        title("Dialog").assertIsDisplayed()
        assertEquals(listOf("Dialog"), opened)
    }

    @Test
    fun searchFindsWhatAndroidDoesNotHave() {
        start()
        rule.onNodeWithContentDescription("Search").performClick()
        searchField.performTextInput("skiplink")
        rule.onAllNodesWithText("SkipLink").onLast().performClick()
        title("SkipLink").assertIsDisplayed()
        rule.onNodeWithText("Not available on Android.", substring = true).assertIsDisplayed()
    }

    @Test
    fun theme() {
        start()
        rule.onNodeWithContentDescription("Theme").performClick()
        rule.onNodeWithText("Dark").performClick()
        rule.onNodeWithText("Dark").assertIsSelected()
    }

    @Test
    fun codeAndApi() {
        start("Button")
        rule.onNodeWithText("CfButton(onClick = {}) { Text(\"Save changes\") }", substring = true).assertDoesNotExist()
        rule.onAllNodesWithText("Code").onFirst().performScrollTo().performClick()
        rule.onNodeWithText("CfButton(onClick = {}) { Text(\"Save changes\") }", substring = true).assertIsDisplayed()
        title("API").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("fun CfButton(", substring = true).assertExists()
    }

    @Test
    fun withoutTheDocumentation() {
        start("Card", docs = null)
        rule.onNodeWithText("npm run docs:native", substring = true).assertIsDisplayed()
        title("Card").assertIsDisplayed()
        rule.onNodeWithText("Installation").assertDoesNotExist()
        rule.onNodeWithText("API").assertDoesNotExist()
    }

    private val closed = SemanticsMatcher.keyIsDefined(SemanticsActions.Expand)

    /** Draws the page of each component. */
    @Test
    fun allPages() {
        val docs = testDocs
        var current by mutableStateOf(docs.components.first())
        rule.setContent {
            CofobTheme { Column(Modifier.verticalScroll(rememberScrollState())) { ComponentPage(docs, current) {} } }
        }
        docs.components.forEach {
            current = it
            rule.mainClock.advanceTimeBy(100)
            assertEquals(it.name, it.examples.size, rule.onAllNodes(hasText("Code") and closed).fetchSemanticsNodes().size)
        }
    }

    /**
     * WCAG has no minimum contrast for controls that people cannot use. The framework skips a disabled element, but not the text
     * in it, because only the button around the text is disabled.
     */
    private val contrastOfDisabledElements = object : TypeSafeMatcher<AccessibilityViewCheckResult>() {
        override fun matchesSafely(result: AccessibilityViewCheckResult): Boolean {
            var element: ViewHierarchyElement? = result.element
            while (element != null && element.isEnabled) element = element.parentView
            return element != null && result.accessibilityHierarchyCheck == TextContrastCheck::class.java
        }

        override fun describeTo(description: Description) {
            description.appendText("the contrast of a disabled element")
        }
    }

    private fun check(page: String, mode: CfColorMode) {
        start(page, mode = mode)
        rule.waitForIdle()
        rule.onNode(isRoot()).checkRoboAccessibility(
            RoborazziATFAccessibilityCheckOptions(
                // The text of a link is the name of a component, such as "Link", and "Code" is below each example.
                RoborazziATFAccessibilityChecker(
                    AccessibilityCheckPreset.getAccessibilityHierarchyChecksForPreset(AccessibilityCheckPreset.LATEST)
                        .filterNotTo(mutableSetOf()) { it is DuplicateSpeakableTextCheck || it is LinkPurposeUnclearCheck },
                    suppressions = contrastOfDisabledElements,
                ),
                failureLevel = RoborazziATFAccessibilityChecker.CheckLevel.Warning,
            ),
        )
    }

    @Test
    fun accessibilityOfTheStart() = check("Start", CfColorMode.Dark)

    @Test
    @Config(qualifiers = "w411dp-h3000dp-xhdpi")
    fun accessibilityOfAComponent() = check("Button", CfColorMode.Light)

    @Test
    @Config(qualifiers = "w1280dp-h3000dp-xhdpi")
    fun accessibilityOfTheFoundations() = check("Foundations", CfColorMode.Dark)

    @Test
    fun accessibilityOfTheRules() = check("Rules", CfColorMode.Light)

    private fun picture(name: String) = rule.onNode(isRoot()).captureRoboImage("src/test/screenshots/app/$name.webp", pictureOptions)

    @Test
    fun phonePicture() {
        start("Button")
        picture("phone.light")
    }

    @Test
    fun searchPicture() {
        start("Button")
        rule.onNodeWithContentDescription("Search").performClick()
        searchField.performTextInput("dialog")
        rule.waitForIdle()
        ShadowLooper.idleMainLooper(100, TimeUnit.MILLISECONDS)
        captureScreenRoboImage("src/test/screenshots/app/search.light.webp", roborazziOptions = pictureOptions)
    }

    @Test
    @Config(qualifiers = "w1280dp-h800dp-xhdpi")
    fun tabletPicture() {
        start("Foundations", mode = CfColorMode.Dark)
        picture("tablet.dark")
    }
}
