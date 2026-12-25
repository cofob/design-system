package dev.cofob.design

import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.advanceEventTime
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsFocused
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.click
import androidx.compose.ui.test.down
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasAnyDescendant
import androidx.compose.ui.test.hasStateDescription
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.test.up
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.unit.dp
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.temporal.ChronoUnit
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The charts, the calendar, and the board. */
@OptIn(ExperimentalTestApi::class)
class CfChartTest(style: CfStyle) : StyleTest(style) {
    private fun line(vararg values: Double?, muted: Boolean = false) =
        CfLineChartSeries("Line", values.mapIndexed { index, y -> CfLineChartPoint(index.toDouble(), y) }, muted = muted)

    private fun state(text: String) = hasStateDescription(text)

    @Test
    fun sparklinePoints() {
        val runs = sparklineRuns(listOf(0f, 10f, null, 5f, Float.NaN), null, null, Size(100f, 20f))
        assertEquals(listOf(listOf(Offset(0f, 20f), Offset(25f, 0f)), listOf(Offset(75f, 10f))), runs)
        val fixed = sparklineRuns(listOf(5f, 50f), 0f, 10f, Size(100f, 20f))
        assertEquals(listOf(Offset(0f, 10f), Offset(100f, 0f)), fixed.single())
        assertEquals(emptyList<Any>(), sparklineRuns(emptyList(), null, null, Size(1f, 1f)))
    }

    @Test
    fun chartNumbers() {
        assertEquals(listOf(1.0, 2.0, 2.5, 5.0, 10.0, 0.2), listOf(0.9, 1.1, 2.1, 3.0, 7.0, 0.11).map(::niceStep))
        assertEquals(listOf(-0.2, 0.0, 0.2), multiples(-0.3, 0.3, 0.2))
        val data = LineChartData(listOf(line(1.0, 42.0, null, 4.0)), null, null, emptyList(), null)
        val scale = data.yScale(5)
        assertEquals(listOf(0.0, 50.0), listOf(scale.min, scale.max))
        assertEquals(21.5, data.lines[0].valueAt(0.5)!!, 0.0)
        assertNull(data.lines[0].valueAt(1.5))
        assertEquals(3.0, data.positionAt(0.95), 0.0)
        val steps = LineChartData(listOf(line(1.0, 2.0)), null, null, emptyList(), 0.4)
        assertEquals(listOf(0.0, 0.4, 0.8, 1.0), steps.positions)
    }

    @Test
    fun timeTicksFollowTheClock() {
        val berlin = ZoneId.of("Europe/Berlin")
        fun time(text: String) = Instant.parse(text).toEpochMilli().toDouble()
        // The clock goes forward on 29 March 2026 at 2:00.
        val ticks = timeTicks(time("2026-03-28T23:00:00Z"), time("2026-03-29T10:00:00Z"), berlin, 5.0).first()
        val hours = ticks.map { Instant.ofEpochMilli(it.time.toLong()).atZone(berlin).hour }
        assertEquals(listOf(0, 3, 6, 9, 12), hours)
        val years = timeTicks(time("2024-02-01T00:00:00Z"), time("2026-07-01T00:00:00Z"), ZoneOffset.UTC, 4.0).first()
        assertEquals(listOf(ChronoUnit.YEARS, ChronoUnit.YEARS), years.map { it.field })
    }

    @Test
    fun lineChartCursor() {
        var cursor by mutableStateOf<Double?>(null)
        setContent { CfLineChart(listOf(line(1.0, 2.0, null)), cursor, { cursor = it }, "Chart", Modifier.width(300.dp), xLabel = "Week") }
        val plot = rule.onNodeWithContentDescription("Chart").assert(state("Week 2: Line No data"))
        plot.requestFocus().performKeyInput { pressKey(Key.DirectionLeft) }.assert(state("Week 1: Line 2"))
        assertEquals(1.0, cursor!!, 0.0)
        plot.performKeyInput { pressKey(Key.MoveHome) }.assert(state("Week 0: Line 1"))
        plot.performTouchInput { down(centerRight - Offset(1f, 0f)) }.assert(state("Week 2: Line No data"))
        plot.performTouchInput { up() }
        assertNull(cursor)
        plot.performSemanticsAction(SemanticsActions.SetProgress) { assertTrue(it(1f)) }
        assertEquals(1.0, cursor!!, 0.0)
    }

    @Test
    fun lineChartCursorStaysAfterAPress() {
        setContent { CfLineChart(listOf(line(1.0, 2.0)), "Chart", Modifier.width(300.dp), cursorMode = CfLineChartCursorMode.Press) }
        rule.onNodeWithContentDescription("Chart").performTouchInput { click(centerLeft + Offset(1f, 0f)) }.assert(state("0: Line 1"))
    }

    @Test
    fun lineChartWithoutValues() {
        setContent { CfLineChart(emptyList(), "Chart") }
        rule.onNodeWithContentDescription("Chart: No data").assertIsDisplayed()
    }

    @Test
    fun uptimeBar() {
        val periods = listOf(CfUptimePeriod("Monday", "Up", CfTone.Success), CfUptimePeriod("Tuesday", "Down", CfTone.Danger, "14 minutes"))
        setContent { CfUptimeBar(periods, "API", Modifier.width(200.dp)) }
        val bar = rule.onNodeWithContentDescription("API, Up: 1, Down: 1").assert(state("Tuesday: Down, 14 minutes"))
        bar.requestFocus().performKeyInput { pressKey(Key.DirectionLeft) }.assert(state("Monday: Up"))
        bar.performTouchInput { down(centerRight - Offset(2f, 0f)) }.assert(state("Tuesday: Down, 14 minutes"))
    }

    @Test
    fun calendar() {
        var date by mutableStateOf<LocalDate?>(null)
        val july = YearMonth.of(2026, 7)
        setContent {
            CfCalendar(
                date, { date = it }, initialMonth = july, min = LocalDate.of(2026, 7, 6), max = LocalDate.of(2026, 8, 14),
                isDateEnabled = { it.dayOfWeek != DayOfWeek.SUNDAY }, locale = Locale.UK,
            )
        }
        val format = DateTimeFormatter.ofLocalizedDate(FormatStyle.FULL).withLocale(Locale.UK)
        fun day(day: Int, month: Int) = rule.onNodeWithContentDescription(format.format(LocalDate.of(2026, month, day)))
        day(12, 7).assertIsNotEnabled()
        day(1, 7).assertIsNotEnabled()
        rule.onNodeWithContentDescription("Previous month").assertIsNotEnabled()
        day(31, 7).performClick().assertIsSelected()
        assertEquals(LocalDate.of(2026, 7, 31), date)
        day(31, 7).requestFocus().performKeyInput { pressKey(Key.DirectionRight) }
        rule.onNodeWithText("August 2026").assertIsDisplayed()
        day(1, 8).assertIsFocused().performKeyInput { pressKey(Key.PageDown) }
        day(14, 8).assertIsFocused()
        rule.onNodeWithContentDescription("Next month").assertIsNotEnabled()
    }

    @Test
    fun calendarWeeksStartOnTheFirstDay() {
        val weeks = calendarWeeks(YearMonth.of(2026, 2), DayOfWeek.SUNDAY)
        assertEquals(4, weeks.size)
        assertEquals(LocalDate.of(2026, 2, 1), weeks[0][0])
        assertNull(calendarWeeks(YearMonth.of(2026, 2), DayOfWeek.MONDAY)[0][0])
    }

    private val board = listOf(
        CfBoardColumn("a", "Open", listOf(CfBoardItem("1", "Tent"), CfBoardItem("2", "Map"))),
        CfBoardColumn("b", "Done", emptyList()),
    )

    private fun shape(columns: List<CfBoardColumn>) = columns.joinToString { column -> column.id + column.items.joinToString("") { it.id } }

    @Test
    fun boardMoves() {
        var columns by mutableStateOf(board)
        setContent { CfBoard(columns, Modifier.width(300.dp), onMove = { columns = cfMoveBoardItems(columns, it) }, emptyLabel = "No tasks") }
        rule.onNodeWithText("No tasks").assertIsDisplayed()
        rule.onNodeWithContentDescription("Move Tent").performClick()
        rule.onNodeWithText("Down").performClick()
        assertEquals("a21, b", shape(columns))
        rule.onNodeWithContentDescription("Tent: Open, 2 of 2").assertExists()
        rule.onNodeWithContentDescription("Move Tent").requestFocus()
            .performKeyInput { withKeyDown(Key.AltLeft) { pressKey(Key.DirectionRight) } }
        assertEquals("a2, b1", shape(columns))
        rule.onNodeWithContentDescription("Move Tent").assertIsFocused()
        val actions = rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.CustomActions) and hasAnyDescendant(hasText("Map")))
            .fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertEquals(listOf("To Done"), actions.map { it.label })
        assertTrue(rule.runOnIdle { actions.single().action() })
        assertEquals("a, b21", shape(columns))
    }

    @Test
    fun boardCardsBesideEachOtherHaveTheirFullHeight() {
        setContent { CfBoard(board, Modifier.requiredWidth(800.dp), onMove = {}) }
        for (card in listOf("Tent", "Map")) {
            val text = rule.onNodeWithText(card).getUnclippedBoundsInRoot()
            val handle = rule.onNodeWithContentDescription("Move $card").getUnclippedBoundsInRoot()
            assertEquals((text.top + text.bottom).value / 2, (handle.top + handle.bottom).value / 2, 1.5f)
        }
    }

    @Test
    fun boardDrag() {
        var columns by mutableStateOf(board)
        setContent {
            CfBoard(columns, Modifier.testTag("board").width(300.dp), onMove = { columns = cfMoveBoardItems(columns, it) }, emptyLabel = "No tasks")
        }
        val end = rule.onNodeWithText("No tasks").getUnclippedBoundsInRoot()
        val start = rule.onNodeWithText("Tent").getUnclippedBoundsInRoot()
        rule.onNodeWithTag("board").performTouchInput {
            down(Offset(start.left.toPx() + 5, start.top.toPx() + 5))
            advanceEventTime(viewConfiguration.longPressTimeoutMillis + 100)
            moveTo(Offset(center.x, end.top.toPx() - 40))
            moveTo(Offset(center.x, end.top.toPx()))
            up()
        }
        assertEquals("a2, b1", shape(columns))
    }

    @Test
    fun boardMoveRules() {
        assertNull(findBoardMove(board, "1", BoardDirection.Up))
        assertEquals(CfBoardMove("1", "a", null), findBoardMove(board, "1", BoardDirection.Down))
        assertNull(findBoardMove(board, "1", BoardDirection.Previous))
        assertEquals("a1, b2", shape(cfMoveBoardItems(board, CfBoardMove("2", "b", null))))
        assertEquals(board, cfMoveBoardItems(board, CfBoardMove("2", "missing", null)))
    }
}
