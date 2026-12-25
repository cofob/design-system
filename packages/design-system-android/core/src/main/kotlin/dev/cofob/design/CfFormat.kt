package dev.cofob.design

import android.icu.number.LocalizedNumberFormatter
import android.icu.number.NumberFormatter
import android.icu.number.NumberFormatter.UnitWidth
import android.icu.number.Precision
import android.icu.text.MeasureFormat
import android.icu.util.Measure
import android.icu.util.MeasureUnit
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.platform.LocalConfiguration
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToLong
import kotlin.time.Duration
import kotlin.time.DurationUnit

/** Units of [cfFormatBytes]: by 1000 (kB, MB) or by 1024 (KiB, MiB). */
public enum class CfByteUnits { Decimal, Binary }

/**
 * A number in the language of the app. [format] changes the format:
 * `cfFormatNumber(1284300) { it.notation(Notation.compactShort()) }`.
 */
@Composable
@ReadOnlyComposable
public fun cfFormatNumber(
    value: Number,
    locale: Locale = currentLocale(),
    format: (LocalizedNumberFormatter) -> LocalizedNumberFormatter = { it },
): String = format(NumberFormatter.withLocale(locale)).format(value).toString()

/** A size with at most one decimal place, for example `1.5 MB`. */
@Composable
@ReadOnlyComposable
public fun cfFormatBytes(bytes: Long, units: CfByteUnits = CfByteUnits.Decimal, locale: Locale = currentLocale()): String =
    formatBytes(bytes, units, locale)

/** A time with the two largest units, for example `2h 5m`, `1.5s`, or `240ms`. */
@Composable
@ReadOnlyComposable
public fun cfFormatDuration(duration: Duration, locale: Locale = currentLocale()): String = formatDuration(duration, locale)

@Composable
@ReadOnlyComposable
internal fun currentLocale(): Locale = LocalConfiguration.current.locales[0]

@Composable
@ReadOnlyComposable
internal fun formatPercent(fraction: Float): String = cfFormatNumber(fraction * 100) {
    it.unit(MeasureUnit.PERCENT).precision(Precision.integer())
}

internal fun formatDuration(duration: Duration, locale: Locale): String {
    val format = MeasureFormat.getInstance(locale, MeasureFormat.FormatWidth.NARROW)
    val sign = if (duration.isNegative()) -1 else 1
    val total = duration.absoluteValue.toDouble(DurationUnit.MILLISECONDS)
    if (total.roundToLong() == 0L) return format.format(Measure(0, MeasureUnit.SECOND))
    if (total.roundToLong() < 1000) return format.format(Measure(sign * total.roundToLong(), MeasureUnit.MILLISECOND))
    val tenths = (total / 100).roundToLong()
    if (tenths < 600) return format.format(Measure(sign * tenths / 10.0, MeasureUnit.SECOND))
    // The smaller of the two units decides, so that 59 minutes and 59.9 seconds are 1 hour and not 59 minutes and 60 seconds.
    var index = durationUnits.indexOfFirst { total >= it.second }.coerceAtMost(durationUnits.lastIndex - 1)
    fun rounded(): Long = durationUnits[index + 1].second.let { (total / it).roundToLong() * it }
    while (index > 0 && rounded() >= durationUnits[index - 1].second) index -= 1
    val (unit, size) = durationUnits[index]
    val (restUnit, restSize) = durationUnits[index + 1]
    val rest = (rounded() % size / restSize.toDouble()).roundToLong()
    val first = Measure(sign * (rounded() / size), unit)
    return if (rest == 0L) format.format(first) else format.formatMeasures(first, Measure(rest, restUnit))
}

private val durationUnits = listOf(
    MeasureUnit.DAY to 86_400_000L,
    MeasureUnit.HOUR to 3_600_000L,
    MeasureUnit.MINUTE to 60_000L,
    MeasureUnit.SECOND to 1_000L,
)

internal fun formatBytes(bytes: Long, units: CfByteUnits, locale: Locale): String {
    val base = if (units == CfByteUnits.Binary) 1024 else 1000
    var amount = bytes.toDouble()
    var index = 0
    // The rounded amount decides, so that 999,999 bytes are 1 MB and not 1,000 kB.
    while (index < byteUnits.lastIndex && (abs(amount) * 10).roundToLong() / 10.0 >= base) {
        amount /= base
        index += 1
    }
    val formatter = NumberFormatter.withLocale(locale)
        .precision(if (index == 0) Precision.integer() else Precision.maxFraction(1))
    val text = formatter
        .unit(byteUnits[index])
        .unitWidth(if (index == 0) UnitWidth.FULL_NAME else UnitWidth.SHORT)
        .format(amount)
        .toString()
    if (index == 0 || units == CfByteUnits.Decimal) return text
    // ICU has no binary units.
    val symbol = text.replace(formatter.format(amount).toString(), "").trim()
    return text.replace(symbol, binarySymbols[index])
}

private val byteUnits = listOf(
    MeasureUnit.BYTE,
    MeasureUnit.KILOBYTE,
    MeasureUnit.MEGABYTE,
    MeasureUnit.GIGABYTE,
    MeasureUnit.TERABYTE,
    MeasureUnit.PETABYTE,
)
private val binarySymbols = listOf("", "KiB", "MiB", "GiB", "TiB", "PiB")
