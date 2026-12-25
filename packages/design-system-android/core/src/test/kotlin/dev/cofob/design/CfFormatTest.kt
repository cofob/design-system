package dev.cofob.design

import java.time.Duration
import java.time.Instant
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Duration.Companion.seconds

/** The same cases as in the tests of the web package. */
@RunWith(RobolectricTestRunner::class)
class CfFormatTest {
    private val now = Instant.parse("2026-12-23T15:04:00Z")

    private fun bytes(value: Long, units: CfByteUnits = CfByteUnits.Decimal, locale: Locale = Locale.ENGLISH) =
        formatBytes(value, units, locale)

    private fun relative(distance: Duration, locale: Locale = Locale.ENGLISH) =
        formatRelativeTime(now + distance, now, locale)

    @Test
    fun bytes() {
        assertEquals("512 bytes", bytes(512))
        assertEquals("1.5 MB", bytes(1_536_000))
        assertEquals("1.5 MiB", bytes(1_536_000, CfByteUnits.Binary))
        assertEquals("1 MB", bytes(999_999))
        assertEquals("1 kB", bytes(1000))
        assertEquals("1,5 MB", bytes(1_536_000, locale = Locale.GERMAN).replace('\u00a0', ' '))
        assertEquals("1,5 MiB", bytes(1_536_000, CfByteUnits.Binary, Locale.GERMAN).replace('\u00a0', ' '))
    }

    @Test
    fun duration() {
        fun duration(value: kotlin.time.Duration, locale: Locale = Locale.ENGLISH) = formatDuration(value, locale)
        assertEquals("0s", duration(0.milliseconds))
        assertEquals("240ms", duration(240.milliseconds))
        assertEquals("1.5s", duration(1500.milliseconds))
        assertEquals("1m 20s", duration(80.seconds))
        assertEquals("2h 5m", duration(2.hours + 5.minutes + 10.seconds))
        assertEquals("1h", duration(59.minutes + 59.9.seconds))
        assertEquals("1d", duration(24.hours))
        assertEquals("-1m 20s", duration((-80).seconds))
    }

    @Test
    fun relativeTime() {
        assertEquals("now", relative(Duration.ofSeconds(-59)))
        assertEquals("5 minutes ago", relative(Duration.ofMinutes(-5)))
        assertEquals("1 hour ago", relative(Duration.ofMinutes(-119)))
        assertEquals("in 1 day", relative(Duration.ofHours(26)))
        assertEquals("2 weeks ago", relative(Duration.ofDays(-15)))
        assertEquals("6 years ago", relative(Duration.ofDays(-2475)))
        assertEquals("vor 5 Minuten", relative(Duration.ofMinutes(-5), Locale.GERMAN))
    }

    @Test
    fun relativeTimeDelay() {
        fun delay(distance: Duration) = relativeTimeDelay(now + distance, now)
        assertEquals(60_000, delay(Duration.ZERO))
        assertEquals(30_000, delay(Duration.ofSeconds(-90)))
        assertEquals(60_000, delay(Duration.ofMinutes(-59)))
        assertEquals(30_001, delay(Duration.ofSeconds(90)))
    }

    @Test
    fun initials() {
        assertEquals("GH", initials("Grace Hopper"))
        assertEquals("AB", initials("ada  byron lovelace"))
        assertEquals("🦊F", initials("🦊 Fox"))
        assertEquals("", initials(" "))
    }

    @Test
    fun meterLevels() {
        fun level(value: Float, optimum: Float?) = meterLevel(value, 0f, 100f, 70f, 90f, optimum)
        assertEquals(MeterLevel.Good, level(40f, 0f))
        assertEquals(MeterLevel.Warning, level(80f, 0f))
        assertEquals(MeterLevel.Bad, level(95f, 0f))
        assertEquals(MeterLevel.Bad, level(40f, 100f))
        assertEquals(MeterLevel.Good, meterLevel(95f, 0f, 100f, null, null, null))
    }

    @Test
    fun visiblePages() {
        assertEquals(listOf(1, 2, 3), visiblePages(2, 3, 1))
        assertEquals(listOf(1, 8, 9, 10, 11, 12, 20), visiblePages(10, 20, 2))
        // One page takes the same space as an ellipsis.
        assertEquals(listOf(1, 2, 3, 4, 5, 20), visiblePages(4, 20, 1))
        assertEquals(listOf(1), visiblePages(1, 1, 1))
        assertEquals(emptyList<Int>(), visiblePages(1, 0, 1))
    }
}
