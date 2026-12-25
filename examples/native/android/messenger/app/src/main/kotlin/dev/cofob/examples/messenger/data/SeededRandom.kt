package dev.cofob.examples.messenger.data

/** Numbers from 0 to 1 that are the same for each seed. */
class SeededRandom(seed: Int) {
    private var value = seed.toLong()

    fun next(): Double {
        value = (value * 1_664_525 + 1_013_904_223) and 0xFFFF_FFFF
        return value / 4_294_967_296.0
    }

    fun <T> pick(list: List<T>): T = list[(next() * list.size).toInt()]
}
