package dev.cofob.design

import androidx.compose.ui.test.move
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CfNumberTest {
    private fun rules(min: Double? = null, max: Double? = null, step: Double = 1.0, aligned: Boolean = true, digits: Int? = null) =
        NumberRules(min, max, step, aligned, digits)

    @Test
    fun movesWithoutBinaryErrors() {
        assertEquals(0.3, rules(step = 0.1).move(0.2, 1), 0.0)
        assertEquals(1.4, rules(step = 0.1).move(1.5, -1), 0.0)
    }

    @Test
    fun movesToTheNextStep() {
        assertEquals(15.0, rules(step = 5.0).move(12.0, 1), 0.0)
        assertEquals(10.0, rules(step = 5.0).move(12.0, -1), 0.0)
        assertEquals(-5.0, rules(step = 5.0).move(-3.0, -1), 0.0)
        assertEquals(17.0, rules(step = 5.0, aligned = false).move(12.0, 1), 0.0)
        assertEquals(1.0, rules().move(null, 1), 0.0)
    }

    @Test
    fun staysInTheLimits() {
        val rules = rules(min = 0.0, max = 9.0, step = 4.0)
        assertEquals(8.0, rules.move(4.0, 10), 0.0)
        assertEquals(0.0, rules.move(4.0, -10), 0.0)
        assertEquals(8.0, rules.settle(100.0), 0.0)
        assertEquals("does not jump back", 20.0, rules.move(20.0, 1), 0.0)
        assertEquals(1.35, rules(digits = 2).settle(1.3456), 0.0)
    }

    @Test
    fun calculates() {
        assertEquals(137.142857142857, calculateNumber("960/7")!!, 0.0)
        assertEquals(20.0, calculateNumber("(2 + 3) * 4")!!, 0.0)
        assertEquals(-1.5, calculateNumber("-1,5")!!, 0.0)
        assertEquals(0.3, calculateNumber("0.1+0.2")!!, 0.0)
        listOf("", "1/0", "2 3", "(1", "x", "-", "1..2").forEach { assertNull(it, calculateNumber(it)) }
    }

    @Test
    fun formats() {
        assertEquals("2", formatNumber(2.0, '.'))
        assertEquals("1,25", formatNumber(1.25, ','))
        assertEquals("10000000", formatNumber(1e7, '.'))
        assertEquals("0", formatNumber(-0.0, '.'))
    }
}
