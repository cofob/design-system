package dev.cofob.examples.admin.server



/** Numbers from 0 to 1 that are the same for each seed, so the data of the example does not change. */
class SeededRandom(private var state: Int) {
    fun next(): Double {
        state += 0x6d2b79f5
        var value = (state xor (state ushr 15)) * (1 or state)
        value = (value + (value xor (value ushr 7)) * (61 or value)) xor value
        return (value xor (value ushr 14)).toUInt().toDouble() / 4_294_967_296.0
    }

    fun integer(min: Int, max: Int): Int = min + (next() * (max - min + 1)).toInt()

    fun <T> pick(vararg values: T): T = pick(values.asList())

    fun <T> pick(values: List<T>): T = values[(next() * values.size).toInt()]

    fun hex(length: Int): String = (1..length).joinToString("") { (next() * 16).toInt().toString(16) }
}
