package dev.cofob.design

import androidx.activity.OnBackPressedDispatcher
import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredHeight
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertLeftPositionInRootIsEqualTo
import androidx.compose.ui.test.assertRangeInfoEquals
import androidx.compose.ui.test.assertTopPositionInRootIsEqualTo
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.doubleClick
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.swipe
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The bars, the sidebar, the tabs, and the splitter. */
@OptIn(ExperimentalTestApi::class)
class CfNavigationTest(style: CfStyle) : StyleTest(style) {
    private var current by mutableStateOf("Home")

    private fun items() = listOf("Home", "Inbox").map { CfNavItem(it, it == current, { Text("I") }) { current = it } }

    @Test
    fun barOnPhonesAndRailOnTablets() {
        var width by mutableStateOf(400.dp)
        setContent {
            CfNavScaffold(items(), Modifier.requiredSize(width, 400.dp), topBar = { CfNavbar({ Text("Title") }) }) {
                Text("Page $current", Modifier.padding(it))
            }
        }
        rule.onNodeWithText("Title").assertIsDisplayed()
        rule.onNodeWithText("Home").assertIsSelected()
        rule.onNodeWithText("Inbox").assertTopPositionInRootIsEqualTo(rule.onNodeWithText("Home").getUnclippedBoundsInRoot().top)
        rule.onNodeWithText("Inbox").performClick().assertIsSelected()
        rule.onNodeWithText("Page Inbox").assertIsDisplayed()
        width = 640.dp
        rule.onNodeWithText("Inbox").assertLeftPositionInRootIsEqualTo(rule.onNodeWithText("Home").getUnclippedBoundsInRoot().left)
    }

    @Test
    fun sidebarIsInADrawerOnPhones() {
        setContent {
            CfSidebarScaffold(listOf(CfSidebarGroup("a", items())), Modifier.requiredSize(400.dp)) { openMenu ->
                CfButton(onClick = { openMenu?.invoke() }, enabled = openMenu != null) { Text("Menu") }
            }
        }
        rule.onNodeWithText("Inbox").assertIsNotDisplayed()
        rule.onNodeWithText("Menu").performClick()
        rule.onNodeWithText("Inbox").assertIsDisplayed().performClick()
        assertEquals("Inbox", current)
        rule.onNodeWithText("Inbox").assertIsNotDisplayed()
    }

    @Test
    fun backClosesTheDrawerBeforeThePage() {
        var pageBacks = 0
        lateinit var dispatcher: OnBackPressedDispatcher
        setContent {
            dispatcher = checkNotNull(LocalOnBackPressedDispatcherOwner.current).onBackPressedDispatcher
            CfSidebarScaffold(listOf(CfSidebarGroup("a", items())), Modifier.requiredSize(400.dp)) { openMenu ->
                BackHandler { pageBacks++ }
                CfButton(onClick = { openMenu?.invoke() }) { Text("Menu") }
            }
        }
        rule.onNodeWithText("Menu").performClick()
        rule.onNodeWithText("Inbox").assertIsDisplayed()
        rule.runOnIdle { dispatcher.onBackPressed() }
        rule.onNodeWithText("Inbox").assertIsNotDisplayed()
        assertEquals(0, pageBacks)
        rule.runOnIdle { dispatcher.onBackPressed() }
        assertEquals(1, pageBacks)
    }

    @Test
    fun drawerReturnsTheFocus() {
        setContent {
            CfSidebarScaffold(listOf(CfSidebarGroup("a", items())), Modifier.requiredSize(400.dp)) { openMenu ->
                Column {
                    CfButton(onClick = {}) { Text("Other") }
                    CfButton(onClick = { openMenu?.invoke() }) { Text("Menu") }
                }
            }
        }
        val menu = rule.onNodeWithText("Menu").requestFocus().performKeyInput { pressKey(Key.Enter) }
        rule.onNodeWithText("Inbox").assertIsDisplayed()
        rule.onNode(isRoot()).performKeyInput { pressKey(Key.Escape) }
        rule.onNodeWithText("Inbox").assertIsNotDisplayed()
        menu.assertIsFocused().performKeyInput { pressKey(Key.Enter) }
        rule.onNodeWithText("Inbox").requestFocus().performKeyInput { pressKey(Key.Enter) }
        rule.onNodeWithText("Inbox").assertIsNotDisplayed()
        menu.assertIsFocused()
    }

    @Test
    fun sidebarIsBesideTheContentOnTablets() {
        var width by mutableStateOf(800.dp)
        setContent {
            CfSidebarScaffold(listOf(CfSidebarGroup("a", items())), Modifier.requiredSize(width, 400.dp)) { openMenu ->
                var count by remember { mutableIntStateOf(0) }
                Text("Drawer ${openMenu != null}, count $count", Modifier.clickable { count++ })
            }
        }
        rule.onNodeWithText("Home").assertIsSelected()
        rule.onNodeWithText("Drawer false, count 0").performClick()
        width = 400.dp
        rule.onNodeWithText("Drawer true, count 1").assertExists()
    }

    @Test
    fun sidebarGroups() {
        setContent { CfSidebar(listOf(CfSidebarGroup("a", items(), "Group", collapsible = true, initiallyOpen = false))) }
        rule.onNodeWithText("Inbox").assertDoesNotExist()
        rule.onNodeWithText("Group").assert(SemanticsMatcher.keyIsDefined(SemanticsActions.Expand)).performClick()
        rule.onNodeWithText("Inbox").assertIsDisplayed()
        rule.onNodeWithText("Group").assert(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse))
    }

    @Test
    fun sidebarScrollsToTheSelectedLink() {
        var selected by mutableIntStateOf(15)
        setContent {
            CfSidebar(listOf(CfSidebarGroup("a", List(40) { CfNavItem("Link $it", it == selected) {} })), Modifier.requiredHeight(400.dp))
        }
        rule.onNodeWithText("Link 15").assertIsSelected().assertIsDisplayed()
        rule.onNodeWithText("Link 0").assertIsNotDisplayed()
        val position = rule.onNodeWithText("Link 15").getUnclippedBoundsInRoot()
        selected = 16
        rule.waitForIdle()
        assertEquals(position, rule.onNodeWithText("Link 15").getUnclippedBoundsInRoot())
        selected = 39
        rule.waitForIdle()
        rule.onNodeWithText("Link 39").assertIsDisplayed()
    }

    @Test
    fun tabs() {
        val tabs = listOf(
            CfTab("a", "First") {
                var count by rememberSaveable { mutableIntStateOf(0) }
                Text("Count $count", Modifier.clickable { count++ })
            },
            CfTab("b", "Second") { Text("Content") },
            CfTab("c", "Third", enabled = false) {},
        )
        setContent {
            Column {
                CfTabs(tabs)
                CfTabs(tabs.map { CfTab(it.id, "Side ${it.label}", it.enabled) { Text("Side ${it.id}") } }, orientation = CfOrientation.Vertical)
            }
        }
        rule.onNodeWithText("First").assertIsSelected()
        rule.onNodeWithText("Count 0").performClick()
        rule.onNodeWithText("Third").assertIsNotEnabled()
        rule.onNodeWithText("Second").requestFocus().performKeyInput { pressKey(Key.Enter) }.assertIsSelected()
        rule.onNodeWithText("Content").assertIsDisplayed()
        rule.onNodeWithText("Count 1").assertDoesNotExist()
        rule.onNodeWithText("First").performClick()
        rule.onNodeWithText("Count 1").assertIsDisplayed()
        rule.onNodeWithText("Side Second").performClick().assertIsSelected()
        rule.onNodeWithText("Side b").assertIsDisplayed()
    }

    @Test
    fun tabNavScrollsToTheSelectedLink() {
        setContent { CfTabNav(List(20) { CfNavItem("Link $it", it == 15) {} }, Modifier.requiredWidth(300.dp)) }
        rule.onNodeWithText("Link 15").assertIsSelected().assertIsDisplayed()
        rule.onNodeWithText("Link 0").assertIsNotDisplayed()
    }

    @Test
    fun splitter() {
        val state = CfSplitterState()
        var saved = emptyMap<String, Dp>()
        setContent {
            CfSplitter(
                listOf(
                    CfSplitterPane("a", "Line", CfPaneSize.Fixed(100.dp), max = CfPaneSize.Fixed(150.dp)) { Box(Modifier.testTag("a")) },
                    CfSplitterPane("b") { Box(Modifier.testTag("b")) },
                    CfSplitterPane("c", "Last", CfPaneSize.Share(0.25f)) { Box(Modifier.testTag("c")) },
                ),
                Modifier.requiredSize(400.dp),
                state,
            ) { saved = it }
        }
        rule.onNodeWithTag("a").assertWidthIsEqualTo(100.dp)
        rule.onNodeWithTag("c").assertWidthIsEqualTo(100.dp)
        val line = rule.onNodeWithContentDescription("Line")
        line.assertRangeInfoEquals(ProgressBarRangeInfo(100f, 40f..150f))
        line.requestFocus().performKeyInput { pressKey(Key.DirectionRight) }
        rule.onNodeWithTag("a").assertWidthIsEqualTo(116.dp)
        assertEquals(116.dp, saved["a"])
        line.performTouchInput { swipe(center, center + Offset(400f, 0f)) }
        rule.onNodeWithTag("a").assertWidthIsEqualTo(150.dp)
        rule.onNodeWithContentDescription("Last").performSemanticsAction(SemanticsActions.SetProgress) { assertTrue(it(60f)) }
        rule.onNodeWithTag("c").assertWidthIsEqualTo(60.dp)
        line.performTouchInput { doubleClick() }
        rule.onNodeWithTag("a").assertWidthIsEqualTo(100.dp)
        assertEquals(setOf("c"), saved.keys)
    }

    @Test
    fun splitterWithoutSpaceKeepsTheMinimums() {
        setContent {
            CfSplitter(
                listOf(
                    CfSplitterPane("a", size = CfPaneSize.Fixed(200.dp)) { Box(Modifier.testTag("a")) },
                    CfSplitterPane("b", min = CfPaneSize.Fixed(80.dp)) { Box(Modifier.testTag("b")) },
                ),
                Modifier.requiredSize(181.dp),
            )
        }
        rule.onNodeWithTag("a").assertWidthIsEqualTo(100.dp)
        rule.onNodeWithTag("b").assertWidthIsEqualTo(80.dp)
    }

    @Test
    fun panelAndActionBar() {
        var saved = false
        setContent {
            Column {
                val status: @Composable () -> Unit = { CfStatusBar(end = { Text("End") }) { Text("Status") } }
                CfPanel(Modifier.requiredSize(300.dp), title = "Panel", footer = status) { repeat(50) { Text("Line $it") } }
                CfActionBar({ CfButton(onClick = { saved = true }) { Text("Save") } }) { Text("Not saved") }
            }
        }
        rule.onNodeWithText("Panel").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading))
        rule.onNodeWithText("Line 49").performScrollTo().assertIsDisplayed()
        rule.onNodeWithText("Status").assertIsDisplayed()
        rule.onNodeWithText("End").assertIsDisplayed()
        rule.onNodeWithText("Save").performClick()
        assertTrue(saved)
    }

    /** The footer has space around a composer, and a panel in a tab has none. */
    @Test
    fun panelInATab() {
        setContent {
            Box(Modifier.requiredSize(300.dp).testTag("page")) {
                val panel = CfTab("a", "Tab") {
                    CfPanel(Modifier.testTag("panel"), footer = { Box(Modifier.size(40.dp).testTag("footer")) }) { Text("In the panel") }
                }
                CfTabs(listOf(panel, CfTab("b", "Text") { Text("In the tab", Modifier.testTag("text")) }))
            }
        }
        fun bounds(tag: String) = rule.onNodeWithTag(tag).getUnclippedBoundsInRoot()
        assertEquals(bounds("page").left, bounds("panel").left)
        assertEquals(8f, (bounds("footer").left - bounds("panel").left).value, 0.5f)
        assertEquals(8f, (bounds("panel").bottom - bounds("footer").bottom).value, 0.5f)
        val top = bounds("panel").top
        rule.onNodeWithText("Text").performClick()
        assertEquals(20f, (bounds("text").top - top).value, 0.5f)
    }

    @Test
    fun showTheContentInAScrollingPage() {
        setContent {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                CfTabs(listOf(CfTab("a", "Tab") { Text("In the tab") }))
                CfPanel(title = "Panel") { Text("In the panel") }
                CfSidebar(listOf(CfSidebarGroup("a", items())), footer = { Text("Footer") })
                CfSplitter(listOf(CfSplitterPane("a") { Text("In the splitter") }), Modifier.requiredHeight(100.dp))
            }
        }
        listOf("In the tab", "In the panel", "Inbox", "Footer", "In the splitter").forEach {
            rule.onNodeWithText(it).performScrollTo().assertIsDisplayed()
        }
    }
}
