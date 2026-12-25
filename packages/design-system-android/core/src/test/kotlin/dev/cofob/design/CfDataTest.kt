package dev.cofob.design

import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.advanceEventTime
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.down
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasStateDescription
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performScrollToIndex
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.swipeDown
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.test.up
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import java.time.Instant
import java.time.ZoneOffset
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The table, the list, the tree, and the log. */
@OptIn(ExperimentalTestApi::class)
class CfDataTest(style: CfStyle) : StyleTest(style) {
    private val composed = mutableListOf<Int>()

    private fun numberColumn() = CfTableColumn<Int>("Number", sortKey = "number") {
        composed += it
        Text("Row $it")
    }

    @Test
    fun tableWith10000Rows() {
        val state = LazyListState()
        setContent {
            CfTable(List(10_000) { it }, listOf(numberColumn()), "Table", Modifier.requiredSize(300.dp), key = { it }, state = state)
        }
        rule.onNodeWithText("Row 0").assertIsDisplayed()
        assertTrue("${composed.size} rows", composed.size < 30)
        rule.onNodeWithContentDescription("Table").performScrollToIndex(9_999)
        rule.onNodeWithText("Row 9999").assertIsDisplayed()
        rule.onNodeWithText("Number").assertIsDisplayed()
        assertTrue("${composed.size} rows", composed.size < 60)
        // Scrolling does not draw a visible row again.
        composed.clear()
        rule.runOnIdle { runBlocking { state.scrollToItem(5_000) } }
        rule.runOnIdle { runBlocking { state.scrollBy(40f) } }
        rule.waitForIdle()
        assertEquals(composed.distinct(), composed)
    }

    @Test
    fun tableSort() {
        var sort by mutableStateOf<CfTableSort?>(null)
        setContent { CfTable(listOf(1), listOf(numberColumn()), "Table", sort = sort, onSortChange = { sort = it }) }
        val header = rule.onNodeWithText("Number")
        header.performClick().assert(hasStateDescription("Sorted ascending"))
        header.requestFocus().performKeyInput { pressKey(Key.Enter) }.assert(hasStateDescription("Sorted descending"))
        assertEquals(CfTableSort("number", ascending = false), sort)
    }

    @Test
    fun tableSelection() {
        var selected by mutableStateOf(emptySet<Int>())
        setContent {
            val selection = CfTableSelection(selected, { selected = it }, "All", { it != 3 }) { "Select $it" }
            CfTable(listOf(1, 2, 3), listOf(numberColumn()), "Table", selection = selection)
        }
        val all = rule.onNodeWithContentDescription("All").assertIsOff()
        rule.onNodeWithContentDescription("Select 2").performClick().assertIsOn()
        assertEquals(setOf(2), selected)
        all.assert(SemanticsMatcher.expectValue(SemanticsProperties.ToggleableState, ToggleableState.Indeterminate))
        all.performClick().assertIsOn()
        assertEquals(setOf(1, 2), selected)
        rule.onNodeWithContentDescription("Select 3").assertIsNotEnabled()
        all.performClick()
        assertEquals(emptySet<Int>(), selected)
    }

    @Test
    fun tableStates() {
        var loading by mutableIntStateOf(2)
        var rows by mutableStateOf(emptyList<Int>())
        setContent {
            CfTable(rows, listOf(numberColumn()), "Table", current = { it == 7 }, loadingRows = loading) { Text("Nothing") }
        }
        rule.onNodeWithContentDescription("Loading").assertIsDisplayed()
        loading = 0
        rule.onNodeWithText("Nothing").assertIsDisplayed()
        rows = listOf(7)
        rule.onNodeWithText("Row 7").assertIsSelected()
        rule.onNodeWithText("Nothing").assertDoesNotExist()
    }

    @Test
    fun listWith10000Rows() {
        var clicked = ""
        val items = List(10_000) { CfListItem("$it", "Row $it", "Text") { clicked = "$it" } }
        setContent { CfList(items, Modifier.requiredSize(300.dp), "List") }
        rule.onNodeWithText("Row 40").assertDoesNotExist()
        rule.onNodeWithContentDescription("List").performScrollToIndex(9_999)
        rule.onNodeWithText("Row 9999").assertIsDisplayed().performClick()
        assertEquals("9999", clicked)
    }

    @Test
    fun logWith10000LinesFollowsTheEnd() {
        var lines by mutableStateOf(List(10_000) { CfLogLine(it, "Line $it") })
        setContent { CfLog(lines, "Log", Modifier.requiredSize(300.dp)) }
        rule.onNodeWithText("Line 9999").assertIsDisplayed()
        lines = lines + CfLogLine(10_000, "Line 10000")
        rule.onNodeWithText("Line 10000").assertIsDisplayed()
        rule.onNodeWithContentDescription("Log").performTouchInput { swipeDown() }
        rule.onNodeWithText("Line 10000").assertDoesNotExist()
        lines = lines + CfLogLine(10_001, "Line 10001")
        rule.waitForIdle()
        rule.onNodeWithText("Line 10001").assertDoesNotExist()
        rule.onNodeWithContentDescription("Log").performTouchInput { repeat(5) { swipeUp() } }
        lines = lines + CfLogLine(10_002, "Line 10002")
        rule.onNodeWithText("Line 10002").assertIsDisplayed()
    }

    @Test
    fun logLine() {
        val line = CfLogLine(1, "Could not send", Instant.parse("2026-07-14T08:42:31Z"), "warn")
        setContent { CfLog(listOf(line), "Log", timeZone = ZoneOffset.UTC, announce = true) }
        assertEquals(CfLogTone.Warning, line.tone)
        rule.onNodeWithText("08:42:31 warn  Could not send")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
    }

    private val files = listOf(
        CfTreeItem("a", "Folder", listOf(CfTreeItem("b", "File"), CfTreeItem("c", "Other"))),
        CfTreeItem("d", "Last"),
    )

    @Test
    fun treeWith10000Items() {
        val items = List(100) { folder -> CfTreeItem("$folder", "Folder $folder", List(100) { CfTreeItem("$folder.$it", "File $folder.$it") }) }
        val state = CfTreeState(initiallyExpanded = items.map { it.id }.toSet())
        setContent { CfTree(items, "Tree", Modifier.requiredSize(300.dp), state) }
        rule.onNodeWithText("File 0.50").assertDoesNotExist()
        rule.onNodeWithContentDescription("Tree").performScrollToIndex(10_099)
        rule.onNodeWithText("File 99.99").assertIsDisplayed().performClick().assertIsSelected()
        assertEquals(setOf("99.99"), state.selected)
    }

    @Test
    fun treeKeys() {
        val state = CfTreeState()
        var opened = ""
        setContent { CfTree(files, "Tree", state = state, onOpen = { opened = it }) }
        val folder = rule.onNodeWithText("Folder").requestFocus()
        folder.performKeyInput { pressKey(Key.DirectionRight) }.assert(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse))
        folder.performKeyInput { pressKey(Key.DirectionRight) }
        val file = rule.onNodeWithText("File").assertIsFocused()
        file.performKeyInput { pressKey(Key.Enter) }
        assertEquals("b", opened)
        file.performKeyInput { pressKey(Key.DirectionDown) }
        rule.onNodeWithText("Other").assertIsFocused().performKeyInput { pressKey(Key.DirectionLeft) }
        folder.assertIsFocused().performKeyInput { pressKey(Key.DirectionLeft) }
        rule.onNodeWithText("File").assertDoesNotExist()
        assertEquals(emptySet<String>(), state.expanded)
    }

    @Test
    fun treeSelectsSeveralItems() {
        val state = CfTreeState(initiallyExpanded = setOf("a"))
        setContent { CfTree(files, "Tree", state = state, multiple = true) }
        rule.onNodeWithText("File").performClick()
        rule.onNodeWithText("Last").performClick()
        assertEquals(setOf("b", "d"), state.selected)
        rule.onNodeWithText("File").performClick()
        assertEquals(setOf("d"), state.selected)
    }

    @Test
    fun treeRenames() {
        val state = CfTreeState()
        val names = mutableListOf<String>()
        setContent { CfTree(files, "Tree", state = state, onRename = { id, name -> names += "$id $name" }) }
        rule.onNodeWithText("Last").requestFocus().performKeyInput { pressKey(Key.F2) }
        val field = rule.onNodeWithContentDescription("New name").assertIsFocused()
        field.performTextReplacement("New")
        field.performImeAction()
        assertEquals(listOf("d New"), names)
        rule.onNodeWithText("Last").assertIsFocused().performKeyInput { pressKey(Key.F2) }
        field.performTextReplacement("Other")
        field.performKeyInput { pressKey(Key.Escape) }
        field.assertDoesNotExist()
        assertEquals(1, names.size)
    }

    @Test
    fun treeMoves() {
        var items by mutableStateOf(files)
        val state = CfTreeState(initiallyExpanded = setOf("a"))
        setContent { CfTree(items, "Tree", state = state, onMove = { items = cfMoveTreeItems(items, it) }) }
        fun shape() = items.joinToString { item -> item.id + item.children.orEmpty().joinToString("") { it.id } }
        rule.onNodeWithText("Last").requestFocus().performKeyInput { withKeyDown(Key.AltLeft) { pressKey(Key.DirectionUp) } }
        assertEquals("d, abc", shape())
        val actions = rule.onNodeWithText("File").fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertTrue(rule.runOnIdle { actions.single { it.label == "Move down" }.action() })
        assertEquals("d, acb", shape())
        // Into the folder with a long press and a drag.
        val folder = rule.onNodeWithText("Folder").getUnclippedBoundsInRoot()
        val last = rule.onNodeWithText("Last").getUnclippedBoundsInRoot()
        rule.onNodeWithContentDescription("Tree").performTouchInput {
            val end = Offset(100f, (folder.top + folder.height / 2).toPx())
            down(Offset(100f, (last.top + last.height / 2).toPx()))
            advanceEventTime(viewConfiguration.longPressTimeoutMillis + 100)
            moveTo((end + center) / 2f)
            moveTo(end)
            up()
        }
        assertEquals("acbd", shape())
    }

    @Test
    fun treeContextMenu() {
        var menu = ""
        setContent { CfTree(files, "Tree", onItemContextMenu = { id, _ -> menu = id }, onMove = {}) }
        rule.onNodeWithText("Last").performTouchInput { longClick() }
        assertEquals("d", menu)
    }

    @Test
    fun treeMoveRules() {
        assertNull(cfFindTreeMove(files, listOf("a"), CfTreeDirection.Up))
        assertEquals(CfTreeMove(listOf("b"), "a", CfTreePlace.After), cfFindTreeMove(files, listOf("b"), CfTreeDirection.Out))
        assertEquals(CfTreeMove(listOf("d"), "a", CfTreePlace.Inside), cfFindTreeMove(files, listOf("d"), CfTreeDirection.In))
        assertFalse(isMoveInTree(files, CfTreeMove(listOf("a"), "b", CfTreePlace.After)))
        assertEquals(files, cfMoveTreeItems(files, CfTreeMove(listOf("d"), "missing", CfTreePlace.After)))
    }
}
