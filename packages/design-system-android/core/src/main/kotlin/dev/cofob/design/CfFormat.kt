package dev.cofob.design

import android.icu.number.LocalizedNumberFormatter
import android.icu.number.NumberFormatter
import android.icu.number.NumberFormatter.UnitWidth
import android.icu.number.Precision
import android.icu.util.MeasureUnit
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.platform.LocalConfiguration
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToLong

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

@Composable
@ReadOnlyComposable
internal fun currentLocale(): Locale = LocalConfiguration.current.locales[0]

@Composable
@ReadOnlyComposable
internal fun formatPercent(fraction: Float): String = cfFormatNumber(fraction * 100) {
    it.unit(MeasureUnit.PERCENT).precision(Precision.integer())
}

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
