package dev.cofob.design

import android.view.KeyEvent
import android.view.View
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.requiredHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.error
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.advanceEventTime
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.down
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isHeading
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.moveBy
import androidx.compose.ui.test.onLast
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performMouseInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.rightClick
import androidx.compose.ui.test.up
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Dialogs, drawers, menus, popovers, tooltips, and toasts. */
@OptIn(ExperimentalTestApi::class)
class CfSurfaceTest(style: CfStyle) : StyleTest(style) {
    private var open by mutableStateOf(false)
    private val close = { open = false }

    private fun pressBack() = press(KeyEvent.KEYCODE_BACK)

    private fun press(key: Int) {
        lateinit var view: View
        rule.onNode(isRoot() and hasAnyDescendant(hasText("Inside"))).fetchSemanticsNode().let {
            view = (it.root as ViewRootForTest).view
        }
        rule.runOnUiThread {
            view.rootView.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, key))
            view.rootView.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, key))
        }
    }

    /** Opens [surface] from a button with the focus, closes it with [dismiss], and checks the focus. */
    private fun opensAndReturns(dismiss: () -> Unit, surface: @Composable () -> Unit) {
        setContent {
            Box {
                CfButton(onClick = { open = true }) { Text("Open") }
                surface()
            }
        }
        val button = rule.onNodeWithText("Open").requestFocus().performClick()
        rule.onNodeWithText("Inside").assertIsDisplayed()
        dismiss()
        rule.onNodeWithText("Inside").assertDoesNotExist()
        assertFalse(open)
        button.assertIsFocused()
    }

    @Test
    fun dialogClosesWithBack() = opensAndReturns(::pressBack) {
        if (open) CfDialog(close, title = "Title") { Text("Inside") }
    }

    @Test
    fun dialogClosesWithItsButton() = opensAndReturns({ rule.onNodeWithContentDescription("Close dialog").performClick() }) {
        if (open) CfDialog(close, title = "Title", fullScreenOnPhone = true) { Text("Inside") }
    }

    @Test
    fun drawerClosesWithBack() = opensAndReturns(::pressBack) {
        if (open) CfDrawer(close, title = "Title", side = CfDrawerSide.End) { Text("Inside") }
    }

    @Test
    fun drawerAtTheBottomClosesWithEscape() = opensAndReturns({
        rule.onNodeWithText("Inside").requestFocus()
        press(KeyEvent.KEYCODE_ESCAPE)
    }) {
        if (open) CfDrawer(close, title = "Title") { Text("Inside", Modifier.focusable()) }
    }

    @Test
    fun drawersCloseWithTheirButton() {
        var side by mutableStateOf(CfDrawerSide.Start)
        setContent {
            if (open) CfDrawer(close, title = "Title", side = side) { Text("Inside") }
        }
        CfDrawerSide.entries.forEach {
            side = it
            open = true
            rule.onNodeWithText("Inside").assertIsDisplayed()
            rule.onNodeWithContentDescription("Close drawer").performClick()
            rule.waitForIdle()
            assertFalse(open)
        }
    }

    @Test
    fun popoverClosesWithBack() = opensAndReturns(::pressBack) {
        CfPopover(open, close) { Text("Inside") }
    }

    @Test
    fun menuSelectsAndCloses() {
        var selected = ""
        opensAndReturns({ rule.onNodeWithText("Inside").performClick() }) {
            CfDropdownMenu(open, close, listOf(CfMenuItem("inside", "Inside")), { selected = it.id })
        }
        assertEquals("inside", selected)
    }

    @Test
    fun menuItems() {
        val selected = mutableListOf<String>()
        val items = listOf(
            CfMenuItem("off", "Off", enabled = false),
            CfMenuItem("grid", "Grid", type = CfMenuItemType.Checkbox, checked = true, keepOpen = true),
            CfMenuGroup("size", "Size", listOf(CfMenuItem("a", "Large", type = CfMenuItemType.Radio, checked = true))),
            CfMenuItem("export", "Export", submenu = listOf(CfMenuItem("pdf", "PDF"))),
        )
        open = true
        setContent { CfDropdownMenu(open, close, items, { selected += it.id }) }
        rule.onNodeWithText("Off").assertIsNotEnabled()
        rule.onNodeWithText("Size").assert(isHeading())
        rule.onNodeWithText("Large").assertIsSelected()
        rule.onNodeWithText("Grid").assertIsOn().performClick()
        assertTrue(open)
        rule.onNodeWithText("Export").performClick()
        rule.onNodeWithText("Grid").assertDoesNotExist()
        rule.onNodeWithText("Export").performClick()
        rule.onNodeWithText("Grid").assertExists()
        rule.onNodeWithText("Export").performClick()
        rule.onNodeWithText("PDF").performClick()
        assertFalse(open)
        assertEquals(listOf("grid", "pdf"), selected)
    }

    @Test
    fun menuKeys() {
        val items = listOf(
            CfMenuItem("off", "Off", enabled = false),
            CfMenuItem("copy", "Copy"),
            CfMenuItem("cut", "Cut"),
            CfMenuItem("export", "Export", submenu = listOf(CfMenuItem("pdf", "PDF"), CfMenuItem("png", "PNG"))),
            CfMenuItem("delete", "Delete"),
        )
        // Also for the window of the menu.
        InstrumentationRegistry.getInstrumentation().setInTouchMode(false)
        setContent {
            Box {
                CfButton(onClick = { open = true }) { Text("Open") }
                CfDropdownMenu(open, close, items, {})
            }
        }
        rule.onNodeWithText("Open").requestFocus().performKeyInput { pressKey(Key.Enter) }
        rule.waitForIdle()
        fun press(key: Key, focused: String) {
            // The menu is the last window.
            rule.onAllNodes(isRoot()).onLast().performKeyInput { pressKey(key) }
            rule.onNodeWithText(focused).assertIsFocused()
        }
        press(Key.MoveEnd, "Delete")
        press(Key.DirectionDown, "Copy")
        press(Key.DirectionUp, "Delete")
        press(Key.MoveHome, "Copy")
        press(Key.C, "Cut")
        press(Key.C, "Copy")
        rule.mainClock.advanceTimeBy(600)
        press(Key.E, "Export")
        press(Key.DirectionRight, "PDF")
        press(Key.DirectionLeft, "Export")
    }

    @Test
    fun contextMenuStaysClosedWhileThePageScrolls() {
        setContent {
            Column(Modifier.requiredHeight(100.dp).verticalScroll(rememberScrollState())) {
                CfContextMenu(listOf(CfMenuItem("inside", "Inside")), {}, "Actions") { Text("File", Modifier.requiredHeight(300.dp)) }
            }
        }
        rule.onNodeWithText("File").performTouchInput {
            down(Offset(10f, 150f))
            repeat(8) {
                advanceEventTime(100)
                moveBy(Offset(0f, -15f))
            }
            up()
        }
        rule.onNodeWithText("Inside").assertDoesNotExist()
    }

    @Test
    fun contextMenuOpensWithTouchMouseAndKeyboard() {
        var clicks = 0
        val selected = mutableListOf<String>()
        setContent {
            CfContextMenu(listOf(CfMenuItem("delete", "Delete")), { selected += it.id }, "File actions") {
                CfButton(onClick = { clicks++ }) { Text("report.pdf") }
            }
        }
        val file = rule.onNodeWithText("report.pdf")
        file.performTouchInput { longClick() }
        rule.onNodeWithText("Delete").performClick()
        file.performMouseInput { rightClick() }
        rule.onNodeWithText("Delete").performClick()
        file.requestFocus().performKeyInput { pressKey(Key.Menu) }
        rule.onNodeWithText("Delete").performClick()
        rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.OnLongClick)).performSemanticsAction(SemanticsActions.OnLongClick)
        rule.onNodeWithText("Delete").performClick()
        assertEquals(List(4) { "delete" }, selected)
        assertEquals(0, clicks)
    }

    @Test
    fun confirmDialogWaitsForTheAction() {
        val action = CompletableDeferred<Unit>()
        open = true
        setContent { if (open) CfConfirmDialog(close, { action.await() }, "Restart?", confirmLabel = "Restart") }
        rule.onNodeWithText("Restart").performClick().assertIsNotEnabled()
        rule.onNodeWithText("Cancel").assertIsNotEnabled()
        assertTrue(open)
        action.complete(Unit)
        rule.waitForIdle()
        assertFalse(open)
    }

    @Test
    fun confirmDialogShowsAnError() {
        open = true
        setContent { CfConfirmDialog(close, { error("No account.") }, "Transfer?", formatError = { it.message }) }
        rule.onNodeWithText("Confirm").performClick().assertIsEnabled()
        rule.onNodeWithText("No account.")
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Assertive))
        assertTrue(open)
    }

    @Test
    fun confirmFromCode() {
        val confirm = CfConfirmState()
        val answers = mutableListOf<Boolean>()
        lateinit var scope: CoroutineScope
        setContent {
            scope = rememberCoroutineScope()
            CfConfirmHost(confirm)
        }
        rule.runOnIdle {
            scope.launch { answers += confirm.ask("First?") }
            scope.launch { answers += confirm.ask("Second?") }
        }
        rule.onNodeWithText("First?").assertIsDisplayed()
        rule.onNodeWithText("Confirm").performClick()
        rule.onNodeWithText("Second?").assertIsDisplayed()
        rule.onNodeWithText("Cancel").performClick()
        rule.waitForIdle()
        assertEquals(listOf(true, false), answers)
    }

    @Test
    fun tooltip() {
        setContent {
            CfButton(onClick = {}) { Text("First") }
            CfTooltip("Stays searchable") { CfButton(onClick = {}) { Text("Archive") } }
        }
        rule.onNodeWithText("First").requestFocus()
        assertEquals(1, rule.onAllNodes(isRoot()).fetchSemanticsNodes().size)
        rule.onNodeWithText("Archive").requestFocus()
        assertEquals(2, rule.onAllNodes(isRoot()).fetchSemanticsNodes().size)
    }

    private val commands = listOf(
        CfCommandGroup(
            "a",
            "Actions",
            listOf(
                CfCommand("new", "New note", keywords = listOf("créate")),
                CfCommand("off", "Archive", enabled = false),
                CfCommand("theme", "Theme", groups = listOf(CfCommandGroup("t", "Themes", listOf(CfCommand("dark", "Dark"))))),
            ),
        ),
    )

    @Test
    fun paletteWithTheKeyboard() {
        val selected = mutableListOf<String>()
        open = true
        setContent { if (open) CfCommandPalette(close, { selected += it.id }, groups = commands) }
        val field = rule.onNode(hasSetTextAction()).assertIsFocused()
        rule.onNodeWithText("New note").assertIsSelected()
        field.performKeyInput {
            pressKey(Key.DirectionDown)
            pressKey(Key.Enter)
        }
        rule.onNodeWithText("Dark").assertIsSelected()
        field.performKeyInput { pressKey(Key.Backspace) }
        rule.onNodeWithText("Archive").assertIsNotEnabled()
        field.performTextInput("create NEW")
        rule.onNodeWithText("Theme").assertDoesNotExist()
        field.performKeyInput { pressKey(Key.Enter) }
        assertEquals(listOf("new"), selected)
        assertFalse(open)
    }

    @Test
    fun paletteStatus() {
        var fails = false
        val search: suspend (String) -> List<CfCommandGroup> = { query ->
            if (fails) error("offline")
            if (query == "x") emptyList() else listOf(CfCommandGroup("p", "People", listOf(CfCommand("p", "Mira"))))
        }
        setContent { CfCommandPalette(close, {}, search = search) }
        val field = rule.onNode(hasSetTextAction())
        rule.onNodeWithText("No commands found").assertDoesNotExist()
        fun type(text: String) {
            field.performTextReplacement(text)
            rule.waitForIdle()
            rule.mainClock.advanceTimeBy(300)
        }
        type("m")
        rule.onNodeWithText("Mira").assertIsDisplayed()
        type("x")
        rule.onNodeWithText("No commands found").assertIsDisplayed()
        fails = true
        type("y")
        rule.onNodeWithText("Could not load results").assertIsDisplayed()
    }

    @Test
    fun toasts() {
        lateinit var toasts: CfToastState
        var undone = false
        rule.mainClock.autoAdvance = false
        setContent {
            toasts = rememberCfToastState()
            CfToastHost(toasts)
        }
        rule.mainClock.advanceTimeByFrame()
        lateinit var upload: CfToast
        rule.runOnUiThread {
            upload = toasts.show("Uploading", "0 of 3", pending = true)
            toasts.show("Archived", action = CfToastAction("Undo") { undone = true })
        }
        rule.mainClock.advanceTimeBy(20_000)
        rule.onNodeWithText("Uploading").assertIsDisplayed()
        rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.LiveRegion)).assertExists()
        rule.runOnUiThread {
            upload.title = "Uploaded"
            upload.pending = false
        }
        rule.mainClock.advanceTimeBy(2000)
        rule.onNodeWithText("Uploaded").assertIsDisplayed()
        rule.mainClock.advanceTimeBy(5000)
        rule.onNodeWithText("Uploaded").assertDoesNotExist()
        rule.onNodeWithText("Undo").performClick()
        rule.mainClock.advanceTimeBy(1000)
        rule.onNodeWithText("Archived").assertDoesNotExist()
        assertTrue(undone)
    }

    @Test
    fun toastOfATask() {
        lateinit var toasts: CfToastState
        lateinit var scope: CoroutineScope
        var result: Int? = 0
        setContent {
            toasts = rememberCfToastState()
            scope = rememberCoroutineScope()
            CfToastHost(toasts)
        }
        rule.runOnIdle {
            scope.launch { result = toasts.track("Running", { "$it pages" }, { "Failed: ${it.message}" }) { error("no file") } }
        }
        rule.mainClock.autoAdvance = false
        rule.mainClock.advanceTimeBy(500)
        rule.onNodeWithText("Failed: no file").assertExists()
        assertNull(result)
    }
}
