package dev.cofob.design

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.isHeading
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performFirstLinkClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import java.time.Instant
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfContentTest(style: CfStyle) : StyleTest(style) {
    private fun <T> value(key: SemanticsPropertyKey<T>, value: T) = SemanticsMatcher.expectValue(key, value)

    @Test
    fun alertIsALiveRegion() {
        var open by mutableStateOf(true)
        setContent {
            if (open) {
                CfAlert(
                    Modifier.testTag("alert"),
                    title = "Saved",
                    tone = CfTone.Success,
                    onDismiss = { open = false },
                ) { Text("The new version is live.") }
            }
            CfAlert(Modifier.testTag("error"), tone = CfTone.Danger) { Text("The upload failed.") }
        }
        rule.onNodeWithTag("alert").assert(value(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
        rule.onNodeWithTag("error").assert(value(SemanticsProperties.LiveRegion, LiveRegionMode.Assertive))
        rule.onNodeWithContentDescription("Dismiss").performClick()
        rule.onNodeWithTag("alert").assertDoesNotExist()
    }

    @Test
    fun formSummaryIsAnAlert() {
        lateinit var name: FocusRequester
        setContent {
            name = remember { FocusRequester() }
            CfForm(summary = "The form has 1 error", errors = listOf(CfFormError("Enter a name", name))) {
                CfTextField(TextFieldState(), Modifier.focusRequester(name).testTag("name"), label = "Name")
            }
        }
        rule.onNodeWithText("The form has 1 error").assertIsDisplayed()
        rule.onNodeWithText("Enter a name").performFirstLinkClick()
        rule.onNodeWithTag("name").assertIsFocused()
    }

    @Test
    fun tagRemoves() {
        var tags by mutableStateOf(listOf("layout", "color"))
        setContent { Row { tags.forEach { tag -> CfTag(tag, onRemove = { tags = tags - tag }) } } }
        rule.onNodeWithContentDescription("Remove layout").performClick()
        assertEquals(listOf("color"), tags)
    }

    @Test
    fun cardIsAButton() {
        var clicks = 0
        setContent { CfCard(Modifier.testTag("card"), onClick = { clicks++ }) { Text("Reports") } }
        val card = rule.onNodeWithTag("card")
        card.assert(value(SemanticsProperties.Role, Role.Button)).performClick()
        card.requestFocus().performKeyInput { pressKey(Key.Enter) }
        assertEquals(2, clicks)
    }

    @Test
    fun progressSaysItsValue() {
        setContent {
            CfProgress(3f, label = "Upload", max = 4f, valueLabel = "3 of 4 files")
            CfProgress(null, label = "Checks")
            CfMeter(95f, label = "Disk", low = 70f, high = 90f, optimum = 0f)
            CfCircularProgress(0.25f, "CPU")
        }
        rule.onNodeWithContentDescription("Upload")
            .assert(value(SemanticsProperties.StateDescription, "3 of 4 files"))
            .assert(value(SemanticsProperties.ProgressBarRangeInfo, ProgressBarRangeInfo(0.75f, 0f..1f)))
        rule.onNodeWithContentDescription("Checks")
            .assert(value(SemanticsProperties.ProgressBarRangeInfo, ProgressBarRangeInfo.Indeterminate))
        rule.onNodeWithContentDescription("Disk")
            .assert(value(SemanticsProperties.StateDescription, "95%, Critical"))
        rule.onNodeWithContentDescription("CPU").assert(value(SemanticsProperties.StateDescription, "25%"))
    }

    @Test
    fun avatarNameHasTheBadge() {
        setContent {
            CfAvatar("Fox", badge = 120)
            CfAvatar("Ada Lovelace", dot = true, badgeLabel = "online")
            CfAvatar("Mira Novak", contentDescription = null)
        }
        rule.onNodeWithContentDescription("Fox, 99+").assertExists()
        rule.onNodeWithContentDescription("Ada Lovelace, online").assertExists()
        rule.onNodeWithText("MN").assertDoesNotExist()
    }

    @Test
    fun relativeTimeStaysCurrent() {
        setContent { CfRelativeTime(Instant.now().minusSeconds(3600)) }
        rule.onNodeWithText("1 hour ago").assertIsDisplayed()
    }

    @Test
    fun disclosureOpens() {
        setContent { CfDisclosure("Requirements") { Text("2 GB of memory") } }
        rule.onNodeWithText("2 GB of memory").assertDoesNotExist()
        val heading = rule.onNodeWithText("Requirements")
        heading.assert(isHeading()).assert(SemanticsMatcher.keyIsDefined(SemanticsActions.Expand)).performClick()
        rule.onNodeWithText("2 GB of memory").assertIsDisplayed()
        heading.assert(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse))
        heading.requestFocus().performKeyInput { pressKey(Key.Spacebar) }
        rule.onNodeWithText("2 GB of memory").assertDoesNotExist()
    }

    @Test
    fun disclosureHasABadge() {
        setContent { CfDisclosure("Search is slow", trailing = { CfBadge("open") }) {} }
        rule.onNodeWithText("Search is slow").assertTextEquals("Search is slow", "open")
    }

    @Test
    fun timelineTakesLinks() {
        var clicks = 0
        val now = Instant.parse("2026-12-23T15:04:00Z")
        val time = @Composable { CfRelativeTime(now.minusSeconds(300), now = now, locale = Locale.ENGLISH) }
        setContent { CfTimeline(listOf(CfTimelineItem({ CfLink("Version 4", { clicks++ }) }, time, toneLabel = "failed"))) }
        rule.onNodeWithText("5 minutes ago").assertIsDisplayed()
        rule.onNode(SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, "failed")).assertExists()
        rule.onNodeWithText("Version 4").performClick()
        assertEquals(1, clicks)
    }

    @Test
    fun disclosureWithoutLinesIsLower() {
        setContent {
            Column {
                CfDisclosure("Lines", Modifier.testTag("lines")) {}
                CfDisclosure("Plain", Modifier.testTag("plain"), divided = false) {}
            }
        }
        rule.onNodeWithTag("plain").assertHeightIsEqualTo(48.dp)
        assertTrue(rule.onNodeWithTag("lines").getUnclippedBoundsInRoot().height > 48.dp)
    }

    @Test
    fun accordionHasOneOpenItem() {
        val items = listOf(CfAccordionItem("a", "First", "Text A"), CfAccordionItem("b", "Second", "Text B"))
        var open by mutableStateOf(setOf("a"))
        var multiple by mutableStateOf(false)
        setContent { CfAccordion(items, open, { open = it }, multiple = multiple) }
        rule.onNodeWithText("Second").performClick()
        assertEquals(setOf("b"), open)
        multiple = true
        rule.onNodeWithText("First").performClick()
        assertEquals(setOf("a", "b"), open)
        rule.onNodeWithText("Second").performClick()
        assertEquals(setOf("a"), open)
    }

    @Test
    fun stepper() {
        val steps = listOf(CfStep("a", "Address"), CfStep("b", "Payment"), CfStep("c", "Confirm", enabled = false))
        var step by mutableStateOf("b")
        setContent { CfStepper(steps, step, onStepChange = { step = it }) }
        rule.onNodeWithText("Payment").assertIsSelected()
        rule.onNodeWithText("Confirm").assertIsNotEnabled()
        rule.onNodeWithText("Address")
            .assert(value(SemanticsProperties.StateDescription, "Completed"))
            .performClick()
            .assertIsSelected()
        assertEquals("a", step)
    }

    @Test
    fun pagination() {
        var page by mutableStateOf(1)
        setContent { CfPagination(page, 3, { page = it }) }
        rule.onNodeWithText("Previous").assertIsNotEnabled()
        rule.onNodeWithText("Next").performClick()
        assertEquals(2, page)
        rule.onNodeWithContentDescription("Page 3").performClick().assertIsSelected()
        rule.onNodeWithText("Next").assertIsNotEnabled()
    }

    @Test
    fun breadcrumbsAndPageLinks() {
        val clicks = mutableListOf<String>()
        setContent {
            CfBreadcrumbs(listOf(CfBreadcrumb("Home") { clicks += "home" }, CfBreadcrumb("Photos")))
            CfPageLinks(next = CfPageLink("Backups") { clicks += "next" })
        }
        rule.onNodeWithText("Home").performClick()
        rule.onNodeWithText("Photos").assertIsSelected().assertHasNoClickAction()
        rule.onNodeWithText("Backups").performClick()
        assertEquals(listOf("home", "next"), clicks)
    }
}
