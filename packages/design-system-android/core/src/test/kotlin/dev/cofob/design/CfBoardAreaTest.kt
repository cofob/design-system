package dev.cofob.design

import androidx.compose.foundation.layout.size
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.TouchInjectionScope
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.swipe
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfColors
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CfBoardAreaTest(style: CfStyle) : StyleTest(style) {
    private var clicked by mutableStateOf("")
    private var held by mutableStateOf("")
    private var columns by mutableStateOf(emptyList<CfBoardColumn>())
    private val moves = mutableListOf<Any>()
    private var seen: CfBoardDrag? = null

    private fun card(id: String) = CfBoardItem(id, "Card $id", onClick = { clicked = id }, menu = { listOf(CfMenuItem("open", "Menu of $id")) }, onMenuSelect = { held = id })

    private fun board(motion: Boolean = true, answer: Boolean = true) {
        columns = listOf(
            CfBoardColumn("a", "Open", listOf(card("1"), card("2"), card("3")), CfHue.Blue),
            CfBoardColumn("b", "Done", listOf(card("4"))),
        )
        rule.setContentWithKeyboard {
            CofobTheme(style, CfColorMode.Light, motion = motion) {
                CfBoardArea(
                    columns,
                    {
                        moves += it
                        if (answer) columns = cfMoveBoardItems(columns, it)
                    },
                    Modifier.size(700.dp, 600.dp).testTag("board"),
                    {
                        moves += it
                        columns = cfMoveBoardColumns(columns, it)
                    },
                ) {
                    seen = drag
                    Columns()
                }
            }
        }
    }

    private fun shape() = columns.joinToString { column -> column.id + column.items.joinToString("") { it.id } }

    private fun place(text: String): DpRect = rule.onNodeWithText(text).getUnclippedBoundsInRoot()

    private fun TouchInjectionScope.at(place: DpRect, y: Float = 0.5f) =
        Offset(((place.left + place.right) / 2).toPx(), (place.top + (place.bottom - place.top) * y).toPx())

    private fun drag(from: String, to: DpRect, y: Float = 0.5f, rest: Long = 400, end: TouchInjectionScope.() -> Unit = { up() }) {
        val start = place(from)
        rule.onNodeWithTag("board").performTouchInput {
            down(at(start))
            advanceEventTime(rest)
            repeat(10) { step -> moveTo(at(start) + (at(to, y) - at(start)) * ((step + 1) / 10f)) }
            end()
        }
        rule.waitForIdle()
    }

    @Test
    fun aCardMovesToAnotherColumn() {
        board()
        drag("Card 1", place("Card 4"), y = 0.9f)
        assertEquals("a23, b41", shape())
        assertEquals(listOf(CfBoardMove("1", "b", null)), moves)
        rule.onNodeWithText("Card 1").assertIsDisplayed()
        assertTrue(place("Card 1").left > place("Card 2").right)
        assertEquals("", clicked + held)
    }

    @Test
    fun aCardMovesInItsColumn() {
        board()
        drag("Card 1", place("Card 2"), y = 1f)
        assertEquals("a213, b4", shape())
        drag("Card 3", place("Card 2"), y = 0f)
        assertEquals("a321, b4", shape())
    }

    @Test
    fun theBoardShowsTheMoveBeforeTheAppAnswers() {
        board(answer = false)
        drag("Card 1", place("Card 4"), y = 0.9f)
        assertEquals("a123, b4", shape())
        assertTrue(place("Card 1").left > place("Card 2").right)
        // The app never does it, so the card goes back.
        rule.mainClock.advanceTimeBy(5000)
        assertEquals(place("Card 2").left, place("Card 1").left)
    }

    @Test
    fun theContentKnowsTheCardInTheAir() {
        board()
        assertEquals(null, seen)
        drag("Card 1", place("Card 4")) { }
        assertEquals(CfBoardDrag("1", "a", "b"), seen)
        // At the edge of a list that cannot scroll, the board has nothing to do.
        val edge = place("Done")
        rule.onNodeWithTag("board").performTouchInput { moveTo(at(edge, 1.2f)) }
        rule.waitForIdle()
        rule.onNodeWithTag("board").performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(null, seen)
    }

    @Test
    fun aCardAndAColumnCanHaveTheSameId() {
        val state = BoardAreaState(CoroutineScope(Dispatchers.Unconfined), emptyList())
        state.lifted += Lifted("1", isColumn = false, Offset.Zero, IntSize(1, 1), 0f)
        assertEquals(true to false, state.isLifted("1") to state.isLifted("1", isColumn = true))
        board()
        columns = listOf(CfBoardColumn("1", "First", listOf(card("2"))), CfBoardColumn("2", "Second", listOf(card("1"))))
        rule.waitForIdle()
        drag("Card 2", place("Card 1"), y = 0.9f)
        assertEquals("1, 212", shape())
        drag("First", place("Card 1"))
        assertEquals("212, 1", shape())
    }

    @Test
    fun aCanceledDragChangesNothing() {
        board()
        val before = place("Card 1")
        drag("Card 1", place("Card 4")) { cancel() }
        assertEquals("a123, b4", shape())
        assertEquals(emptyList<Any>(), moves)
        assertEquals(before, place("Card 1"))
    }

    @Test
    fun aTapAndALongPressAreNotADrag() {
        board()
        rule.onNodeWithText("Card 2").performClick()
        assertEquals("2", clicked)
        drag("Card 3", place("Card 3"))
        rule.onNodeWithText("Menu of 3").performClick()
        assertEquals(listOf("2", "3"), listOf(clicked, held))
        // A quick move scrolls.
        drag("Card 1", place("Card 4"), rest = 0)
        assertEquals("a123, b4", shape())
    }

    @Test
    fun aColumnMovesWithItsHeader() {
        board()
        drag("Open", place("Card 4"))
        assertEquals("b4, a123", shape())
        assertEquals(listOf(CfBoardColumnMove("a", null)), moves)
    }

    @Test
    fun aMoveOfTheAppFlies() {
        board()
        val before = place("Card 1")
        rule.mainClock.autoAdvance = false
        columns = cfMoveBoardItems(columns, CfBoardMove("1", "b", null))
        rule.mainClock.advanceTimeBy(1000)
        rule.mainClock.autoAdvance = true
        rule.waitForIdle()
        assertNotEquals(before, place("Card 1"))
        rule.onNodeWithText("Card 1").assertIsDisplayed()
    }

    @Test
    fun theBoardWorksWithoutAnimations() {
        board(motion = false)
        drag("Card 1", place("Card 4"), y = 0f)
        assertEquals("a23, b14", shape())
        assertEquals(1, rule.onAllNodes(hasText("Card 1")).fetchSemanticsNodes().size)
    }

    @Test
    fun keysAndScreenReadersMoveCards() {
        board()
        rule.onNodeWithText("Card 1").requestFocus().performKeyInput { withKeyDown(Key.AltLeft) { pressKey(Key.DirectionRight) } }
        assertEquals("a23, b14", shape())
        rule.onNodeWithText("Card 1").assertIsFocused()
        val actions = rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.CustomActions).and(hasText("Card 2")))
            .fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertEquals(listOf("Down", "To Done"), actions.map { it.label })
        assertTrue(rule.runOnIdle { actions.last().action() })
        assertEquals("a3, b214", shape())
    }

    @Test
    fun theColumnsScrollAtTheEdge() {
        board()
        columns = columns + ('c'..'h').map { CfBoardColumn("$it", "List $it", listOf(card("$it"))) }
        rule.waitForIdle()
        val start = place("Card 1")
        rule.mainClock.autoAdvance = false
        rule.onNodeWithTag("board").performTouchInput {
            down(at(start))
            advanceEventTime(400)
            moveTo(at(start))
            moveTo(Offset(width - 5f, at(start).y))
        }
        rule.mainClock.advanceTimeBy(6000)
        rule.onNodeWithTag("board").performTouchInput { up() }
        rule.mainClock.autoAdvance = true
        rule.waitForIdle()
        assertEquals("h", columns.last().id)
        assertTrue(shape(), columns.last().items.any { it.id == "1" })
    }

    @Test
    fun theEmptyAreaBelowTheColumnsScrolls() {
        board()
        columns = columns + ('c'..'f').map { CfBoardColumn("$it", "List $it", emptyList()) }
        rule.waitForIdle()
        fun swipe(from: Float, to: Float) {
            rule.onNodeWithTag("board").performTouchInput { swipe(Offset(width * from, height * 0.95f), Offset(width * to, height * 0.95f), 100) }
            rule.waitForIdle()
        }
        repeat(6) { swipe(0.9f, 0.1f) }
        rule.onNodeWithText("List f").assertIsDisplayed()
        repeat(6) { swipe(0.1f, 0.9f) }
        rule.onNodeWithText("Card 1").assertIsDisplayed()
    }

    @Test
    fun hues() {
        // The accent of each hue has enough contrast to the canvas and to its own text.
        for (hue in CfHue.entries) for (dark in listOf(true, false)) {
            val colors = (if (dark) CfColors.Dark else CfColors.Light).withAccent(hue, dark)
            for ((one, two) in listOf(colors.accent to colors.canvas, colors.accent to colors.accentContrast)) {
                val (low, high) = listOf(one.luminance(), two.luminance()).sorted()
                assertTrue("$hue $dark", (high + 0.05f) / (low + 0.05f) >= 4.5f)
            }
        }
    }
}
