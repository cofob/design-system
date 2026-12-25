package dev.cofob.design

import android.icu.text.NumberFormat
import android.text.format.DateFormat
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.format.TextStyle as JavaTextStyle
import java.time.temporal.TemporalAdjusters
import java.time.temporal.WeekFields
import java.util.Locale

/**
 * One month with content for each day. For a date in a form, use [CfDateField].
 *
 * @param min first day that can be selected.
 * @param max last day that can be selected.
 * @param isDateDisabled returns true for a day that cannot be selected.
 * @param today day to mark as today.
 * @param renderDay content of a day, below its number, or null.
 */
@Composable
public fun CfCalendar(
    value: LocalDate?,
    onValueChange: (LocalDate) -> Unit,
    month: YearMonth,
    onMonthChange: (YearMonth) -> Unit,
    modifier: Modifier = Modifier,
    min: LocalDate? = null,
    max: LocalDate? = null,
    isDateDisabled: (LocalDate) -> Boolean = { false },
    today: LocalDate? = null,
    locale: Locale = currentLocale(),
    firstDayOfWeek: DayOfWeek = WeekFields.of(locale).firstDayOfWeek,
    renderDay: ((LocalDate) -> (@Composable () -> Unit)?)? = null,
) {
    val metrics = CofobTheme.metrics
    val direction = LocalLayoutDirection.current
    val requesters = remember(month) { (1..month.lengthOfMonth()).associate { month.atDay(it) to FocusRequester() } }
    // A key can go to a day of another month, so the day takes the focus after the change.
    var target by remember { mutableStateOf<LocalDate?>(null) }
    LaunchedEffect(target, month) {
        target?.let { requesters[it]?.requestFocus() }
        target = null
    }
    val focus = remember { mutableStateOf<LocalDate?>(null) }
    val days = CalendarDays(value, onValueChange, min, max, isDateDisabled, today, locale, renderDay, focus)
    Column(
        modifier.widthIn(max = if (renderDay == null) 352.dp else Dp.Unspecified).fillMaxWidth().onKeyEvent { event ->
            val focused = days.focused ?: return@onKeyEvent false
            val next = moveCalendarDay(focused, event, firstDayOfWeek, direction == LayoutDirection.Rtl)
            if (next != null && event.type == KeyEventType.KeyDown) {
                target = days.clamp(next)
                onMonthChange(YearMonth.from(target))
            }
            next != null
        },
        Arrangement.spacedBy(metrics.space2),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                remember(month, locale) { monthTitle(month, locale) },
                Modifier.weight(1f).padding(start = metrics.space2).semantics {
                    heading()
                    liveRegion = LiveRegionMode.Polite
                },
                CofobTheme.colors.textStrong,
                fontWeight = CfConstants.fontWeightSemibold,
            )
            val previous = month.minusMonths(1)
            val next = month.plusMonths(1)
            MonthButton(R.string.cf_previous_month, 180f, min == null || !previous.atEndOfMonth().isBefore(min)) { onMonthChange(previous) }
            MonthButton(R.string.cf_next_month, 0f, max == null || !next.atDay(1).isAfter(max)) { onMonthChange(next) }
        }
        Column {
            WeekDays(firstDayOfWeek, locale, hasContent = renderDay != null)
            calendarWeeks(month, firstDayOfWeek).forEach { week ->
                Row(Modifier.height(IntrinsicSize.Max)) {
                    week.forEach { date ->
                        val place = Modifier.weight(1f).fillMaxHeight().padding(1.dp)
                        if (date == null) {
                            Spacer(place)
                        } else {
                            Day(date, days, place.focusRequester(requesters.getValue(date)))
                        }
                    }
                }
            }
        }
    }
}

/** [CfCalendar] that keeps its own month. */
@Composable
public fun CfCalendar(
    value: LocalDate?,
    onValueChange: (LocalDate) -> Unit,
    modifier: Modifier = Modifier,
    initialMonth: YearMonth? = null,
    min: LocalDate? = null,
    max: LocalDate? = null,
    isDateDisabled: (LocalDate) -> Boolean = { false },
    today: LocalDate? = null,
    locale: Locale = currentLocale(),
    firstDayOfWeek: DayOfWeek = WeekFields.of(locale).firstDayOfWeek,
    renderDay: ((LocalDate) -> (@Composable () -> Unit)?)? = null,
) {
    var month by rememberSaveable {
        val start = value ?: (today ?: LocalDate.now()).let { if (min != null && it < min) min else if (max != null && it > max) max else it }
        mutableStateOf(initialMonth ?: YearMonth.from(start))
    }
    CfCalendar(value, onValueChange, month, { month = it }, modifier, min, max, isDateDisabled, today, locale, firstDayOfWeek, renderDay)
}

private class CalendarDays(
    val value: LocalDate?,
    val onValueChange: (LocalDate) -> Unit,
    val min: LocalDate?,
    val max: LocalDate?,
    val isDateDisabled: (LocalDate) -> Boolean,
    val today: LocalDate?,
    val locale: Locale,
    val renderDay: ((LocalDate) -> (@Composable () -> Unit)?)?,
    focus: MutableState<LocalDate?>,
) {
    var focused by focus

    fun clamp(date: LocalDate): LocalDate = when {
        min != null && date < min -> min
        max != null && date > max -> max
        else -> date
    }

    fun isDisabled(date: LocalDate) = clamp(date) != date || isDateDisabled(date)
}

@Composable
private fun MonthButton(label: Int, rotation: Float, enabled: Boolean, onClick: () -> Unit) {
    CfIconButton(onClick, stringResource(label), variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm, enabled = enabled) {
        Icon(CfIcons.ChevronRight, contentDescription = null, Modifier.rotate(rotation))
    }
}

@Composable
private fun WeekDays(first: DayOfWeek, locale: Locale, hasContent: Boolean) {
    val metrics = CofobTheme.metrics
    val start = if (hasContent) metrics.space1_5 else 0.dp
    Row {
        repeat(7) { index ->
            val day = first.plus(index.toLong())
            val long = day.getDisplayName(JavaTextStyle.FULL_STANDALONE, locale)
            Text(
                day.getDisplayName(JavaTextStyle.SHORT_STANDALONE, locale),
                Modifier.weight(1f).padding(vertical = metrics.space1).padding(start = start).semantics { contentDescription = long },
                CofobTheme.colors.textMuted,
                textAlign = if (hasContent) TextAlign.Start else TextAlign.Center,
                overflow = TextOverflow.Clip,
                softWrap = false,
                maxLines = 1,
                style = cfTextStyle(metrics.fontXs.small, CfConstants.fontWeightMedium),
            )
        }
    }
}

@Composable
private fun Day(date: LocalDate, days: CalendarDays, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val selected = date == days.value
    val disabled = days.isDisabled(date)
    val content = days.renderDay?.invoke(date)
    val shape = RoundedCornerShape(metrics.radiusMd)
    val background = when {
        selected || !disabled && interactionSource.isHighlighted() -> colors.accentSoft
        content != null && !disabled -> colors.surfaceMuted
        else -> Color.Transparent
    }
    val color = when {
        selected -> colors.accent
        disabled -> colors.textMuted
        else -> colors.textStrong
    }
    val label = remember(date, days.locale) {
        DateTimeFormatter.ofLocalizedDate(FormatStyle.FULL).withLocale(days.locale).format(date)
    }
    val todayText = stringResource(R.string.cf_today).takeIf { date == days.today }
    val number = remember(date, days.locale) { NumberFormat.getIntegerInstance(days.locale).format(date.dayOfMonth) }
    Column(
        modifier
            .focusRing(interactionSource, metrics.radiusMd)
            .onFocusChanged { if (it.isFocused) days.focused = date else if (days.focused == date) days.focused = null }
            .clip(shape)
            .background(background)
            .then(if (selected) Modifier.border(2.dp, colors.accent, shape) else Modifier)
            .selectable(selected, interactionSource, clickIndication(), enabled = !disabled, role = Role.Button) {
                days.onValueChange(date)
            }
            .semantics {
                contentDescription = label
                todayText?.let { stateDescription = it }
            }
            .heightIn(min = if (days.renderDay == null) maxOf(metrics.controlHeightMd, 46.dp) else 72.dp * metrics.densityScale)
            .padding(if (days.renderDay == null) PaddingValues() else PaddingValues(metrics.space1_5)),
        if (days.renderDay == null) Arrangement.Center else Arrangement.spacedBy(metrics.space1),
        if (days.renderDay == null) Alignment.CenterHorizontally else Alignment.Start,
    ) {
        val isToday = date == days.today
        val weight = if (isToday) CfConstants.fontWeightBold else if (selected) CfConstants.fontWeightSemibold else CfConstants.fontWeightNormal
        Text(
            number,
            Modifier.clearAndSetSemantics {}.drawBehind {
                val line = 2.dp.toPx()
                if (isToday) drawRect(color, Offset(0f, size.height), Size(size.width, line))
            },
            color,
            style = cfTextStyle(metrics.fontSm.small, weight, metrics.lineHeightSnug).copy(fontFeatureSettings = "tnum"),
        )
        if (content != null) {
            CompositionLocalProvider(
                LocalContentColor provides if (disabled) colors.textMuted else colors.text,
                LocalTextStyle provides cfTextStyle(metrics.fontXs.small, lineHeight = metrics.lineHeightSnug),
                content = content,
            )
        }
    }
}

private fun monthTitle(month: YearMonth, locale: Locale): String =
    DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(locale, "LLLLyyyy"), locale).format(month)

/** The weeks of the month. The days of the other months are null. */
internal fun calendarWeeks(month: YearMonth, firstDayOfWeek: DayOfWeek): List<List<LocalDate?>> {
    val start = month.atDay(1).with(TemporalAdjusters.previousOrSame(firstDayOfWeek))
    return generateSequence(start) { it.plusWeeks(1) }
        .takeWhile { it <= month.atEndOfMonth() }
        .map { week -> List(7) { day -> week.plusDays(day.toLong()).takeIf { YearMonth.from(it) == month } } }
        .toList()
}

/** The day that a key moves to, or null for other keys. */
private fun moveCalendarDay(date: LocalDate, event: KeyEvent, firstDayOfWeek: DayOfWeek, rtl: Boolean): LocalDate? = when (event.key) {
    Key.DirectionLeft -> date.plusDays(if (rtl) 1 else -1)
    Key.DirectionRight -> date.plusDays(if (rtl) -1 else 1)
    Key.DirectionUp -> date.minusWeeks(1)
    Key.DirectionDown -> date.plusWeeks(1)
    Key.MoveHome -> date.with(TemporalAdjusters.previousOrSame(firstDayOfWeek))
    Key.MoveEnd -> date.with(TemporalAdjusters.nextOrSame(firstDayOfWeek.minus(1)))
    Key.PageUp -> if (event.isShiftPressed) date.minusYears(1) else date.minusMonths(1)
    Key.PageDown -> if (event.isShiftPressed) date.plusYears(1) else date.plusMonths(1)
    else -> null
}
