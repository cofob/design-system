package dev.cofob.design

import android.icu.text.RelativeDateTimeFormatter
import android.icu.text.RelativeDateTimeFormatter.AbsoluteUnit
import android.icu.text.RelativeDateTimeFormatter.RelativeDateTimeUnit
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale
import kotlin.math.abs
import kotlinx.coroutines.delay

/**
 * Time since [value], for example `5 minutes ago`. The text stays current. A long press shows the date.
 *
 * @param now time to compare with. The default is the clock.
 */
@Composable
public fun CfRelativeTime(
    value: Instant,
    modifier: Modifier = Modifier,
    now: Instant? = null,
    timeZone: ZoneId = ZoneId.systemDefault(),
    locale: Locale = currentLocale(),
) {
    val date = remember(value, timeZone, locale) {
        DateTimeFormatter.ofLocalizedDateTime(FormatStyle.LONG, FormatStyle.SHORT)
            .withLocale(locale)
            .format(value.atZone(timeZone))
    }
    CfTooltip(date, modifier) { Text(cfRelativeTime(value, now, locale)) }
}

/** The text of [CfRelativeTime], for a part of another text. It stays current. */
@Composable
public fun cfRelativeTime(value: Instant, now: Instant? = null, locale: Locale = currentLocale()): String {
    val time by produceState(now ?: Instant.now(), value, now) {
        while (now == null) {
            this.value = Instant.now()
            // The limit is for a changed clock.
            delay(relativeTimeDelay(value, this.value).coerceIn(50, HOUR))
        }
    }
    return formatRelativeTime(value, time, locale)
}

private const val MINUTE = 60_000L
private const val HOUR = 60 * MINUTE
private const val DAY = 24 * HOUR

private val relativeUnits = listOf(
    RelativeDateTimeUnit.YEAR to DAY * 1461 / 4,
    RelativeDateTimeUnit.MONTH to DAY * 487 / 16,
    RelativeDateTimeUnit.WEEK to 7 * DAY,
    RelativeDateTimeUnit.DAY to DAY,
    RelativeDateTimeUnit.HOUR to HOUR,
    RelativeDateTimeUnit.MINUTE to MINUTE,
)

/** The distance with one unit. Less than a minute is `now`. */
internal fun formatRelativeTime(value: Instant, now: Instant, locale: Locale): String {
    val distance = value.toEpochMilli() - now.toEpochMilli()
    val formatter = RelativeDateTimeFormatter.getInstance(locale)
    val (unit, size) = relativeUnits.firstOrNull { abs(distance) >= it.second }
        ?: return formatter.format(RelativeDateTimeFormatter.Direction.PLAIN, AbsoluteUnit.NOW)
    // Minus zero is not possible, because the distance is at least one unit.
    return formatter.formatNumeric((distance / size).toDouble(), unit)
}

/** Milliseconds until the text changes. */
internal fun relativeTimeDelay(value: Instant, now: Instant): Long {
    val elapsed = now.toEpochMilli() - value.toEpochMilli()
    val index = relativeUnits.indexOfFirst { abs(elapsed) >= it.second }
    val size = relativeUnits.getOrNull(index)?.second
    if (elapsed < 0) return if (size == null) MINUTE - elapsed else -elapsed % size + 1
    val larger = if (index > 0) relativeUnits[index - 1].second else Long.MAX_VALUE
    val step = size ?: MINUTE
    return minOf((elapsed / step + 1) * step, larger) - elapsed
}
