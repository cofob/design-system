package dev.cofob.design

import androidx.compose.ui.semantics.getOrNull
import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode

/** Limits and steps of a number. Decimal arithmetic keeps 0.1 + 0.2 at 0.3. */
internal class NumberRules(
    val min: Double?,
    val max: Double?,
    val step: Double,
    /** Without it, the number can be between two steps. */
    val aligned: Boolean,
    val maxFractionDigits: Int?,
) {
    fun clamp(value: Double): Double = when {
        min != null && value < min -> min
        max != null && value > max -> highest(max)
        else -> value
    }

    /** Rounds a finished number to the decimals and applies the limits. */
    fun settle(value: Double): Double =
        clamp(maxFractionDigits?.let { value.decimal().setScale(it, RoundingMode.HALF_UP).toDouble() } ?: value)

    /** Moves by steps. A number between two steps goes to the next one. */
    fun move(value: Double?, steps: Int): Double {
        val from = (value ?: 0.0).decimal()
        val size = step.decimal()
        val offset = if (!aligned) BigDecimal.ZERO else (from - base()).mod(size)
        val moved = when {
            offset.signum() == 0 -> from + size * steps.toBigDecimal()
            steps > 0 -> from - offset + size * steps.toBigDecimal()
            else -> from - offset + size * (steps + 1).toBigDecimal()
        }
        val next = settle(moved.toDouble())
        // A value beyond a limit must not jump against the direction.
        return if (value != null && (next - value) * steps < 0) value else next
    }

    /** The highest number with a full step. */
    private fun highest(max: Double): Double {
        if (!aligned) return max
        val aligned = max.decimal() - (max.decimal() - base()).mod(step.decimal())
        return if (min != null && aligned < min.decimal()) max else aligned.toDouble()
    }

    private fun base() = (min ?: 0.0).decimal()
}

private fun Double.decimal(): BigDecimal = toString().toBigDecimal()

private fun BigDecimal.mod(divisor: BigDecimal): BigDecimal {
    val rest = remainder(divisor)
    return if (rest.signum() < 0) rest + divisor else rest
}

/** The number without an exponent and without zeros at the end. */
internal fun formatNumber(value: Double, separator: Char): String {
    val decimal = value.decimal()
    if (decimal.signum() == 0) return "0"
    return decimal.stripTrailingZeros().toPlainString().replace('.', separator)
}

/** Calculates text such as `1.5 / 2` or `(2 + 3) * 4`. A comma is a decimal point. Returns null for other text. */
internal fun calculateNumber(text: String): Double? {
    if (text.length > 200) return null
    val tokens = numberToken.findAll(text.replace(',', '.').replace('٫', '.').replace('−', '-'))
        .map { it.value }
        .toList()
    var position = 0
    fun next() = tokens.getOrNull(position)

    fun sum(): Double {
        fun factor(): Double = when (val token = tokens.getOrNull(position++)) {
            "-" -> -factor()
            "+" -> factor()
            "(" -> sum().let { if (tokens.getOrNull(position++) == ")") it else Double.NaN }
            else -> token?.takeIf { it[0].isDigit() || it[0] == '.' }?.toDoubleOrNull() ?: Double.NaN
        }

        fun product(): Double {
            var value = factor()
            while (next() == "*" || next() == "/") {
                value = if (tokens[position++] == "*") value * factor() else value / factor()
            }
            return value
        }

        var value = product()
        while (next() == "+" || next() == "-") {
            value = if (tokens[position++] == "+") value + product() else value - product()
        }
        return value
    }

    val result = sum()
    if (position != tokens.size || !result.isFinite()) return null
    // 15 digits remove the errors of binary rounding.
    return result.toBigDecimal().round(MathContext(15)).toDouble()
}

private val numberToken = Regex("""\d+\.?\d*|\.\d+|\S""")
