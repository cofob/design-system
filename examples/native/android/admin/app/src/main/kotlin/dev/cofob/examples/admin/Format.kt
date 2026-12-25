package dev.cofob.examples.admin

import android.icu.number.Notation
import android.icu.number.NumberFormatter
import android.icu.number.Precision
import android.icu.number.Scale
import android.icu.util.MeasureUnit
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import dev.cofob.design.CfByteUnits
import dev.cofob.design.CfRelativeTime
import dev.cofob.design.cfFormatBytes
import dev.cofob.design.cfFormatDuration
import dev.cofob.design.cfRelativeTime
import java.time.Clock
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale
import kotlin.time.Duration.Companion.milliseconds

/** The time of the app. Tests set a fixed one. */
var clock: Clock = Clock.systemDefaultZone()

/** With a fixed clock, the times in the views do not change. */
private val fixedNow: Instant? get() = clock.instant().takeIf { clock == Clock.fixed(it, clock.zone) }

/** Texts with the language and the time zone from the account page. */
class Format(val locale: Locale, val zone: ZoneId) {
    private val numbers = NumberFormatter.withLocale(locale)

    // The names of the months are long in some languages, so the order comes from the language too.
    private fun pattern(skeleton: String) =
        DateTimeFormatter.ofPattern(android.text.format.DateFormat.getBestDateTimePattern(locale, skeleton), locale).withZone(zone)

    private val shortDate = pattern("dMMM")
    private val longDate = pattern("dMMMM")
    private val hour = pattern("Hm")
    private val full = DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT).withLocale(locale).withZone(zone)

    fun number(value: Number): String = numbers.format(value).toString()

    fun compact(value: Number): String = numbers.notation(Notation.compactShort()).precision(Precision.maxFraction(1)).format(value).toString()

    fun percent(fraction: Double, digits: Int = 2): String =
        numbers.unit(MeasureUnit.PERCENT).scale(Scale.powerOfTen(2)).precision(Precision.fixedFraction(digits)).format(fraction).toString()

    fun date(time: Long): String = shortDate.format(Instant.ofEpochMilli(time))

    fun day(time: Long): String = longDate.format(Instant.ofEpochMilli(time))

    fun time(time: Long): String = hour.format(Instant.ofEpochMilli(time))

    fun dateTime(time: Long): String = full.format(Instant.ofEpochMilli(time))

    @Composable
    fun bytes(value: Long): String = cfFormatBytes(value, locale = locale)

    @Composable
    fun memory(megabytes: Int): String = cfFormatBytes(megabytes * 1024L * 1024, CfByteUnits.Binary, locale)

    @Composable
    fun duration(milliseconds: Long): String = cfFormatDuration(milliseconds.milliseconds, locale)

    /** For a part of a text. Alone, use [Ago]. */
    @Composable
    fun ago(time: Long): String = cfRelativeTime(Instant.ofEpochMilli(time), fixedNow, locale)
}

val LocalFormat = staticCompositionLocalOf { Format(Locale.UK, ZoneId.systemDefault()) }

@Composable
fun Ago(time: Long, modifier: Modifier = Modifier) {
    val format = LocalFormat.current
    CfRelativeTime(Instant.ofEpochMilli(time), modifier, fixedNow, format.zone, format.locale)
}
