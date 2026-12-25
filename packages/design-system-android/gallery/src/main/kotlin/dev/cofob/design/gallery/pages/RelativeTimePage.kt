package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfRelativeTime
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.Instant
import java.time.ZoneId
import java.util.Locale

/** A fixed time, so that the pictures do not change. */
private val now = Instant.parse("2026-12-23T15:04:00Z")

@Composable
fun RelativeTimeExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Text("Last backup:")
        CfRelativeTime(Instant.parse("2020-03-14T09:26:00Z"), now = now)
    }
}

@Composable
fun RelativeTimeUnitsExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfRelativeTime(now.minusSeconds(20), now = now)
        CfRelativeTime(now.minusSeconds(5 * 60), now = now)
        CfRelativeTime(now.plusSeconds(26 * 3600), now = now)
    }
}

@Composable
fun RelativeTimeLocaleExample() {
    CfRelativeTime(
        Instant.parse("2020-03-14T09:26:00Z"),
        now = now,
        timeZone = ZoneId.of("Europe/Berlin"),
        locale = Locale.GERMAN,
    )
}

val RelativeTimePage = Page(
    "RelativeTime",
    listOf(
        Example("Basic") { RelativeTimeExample() },
        Example("Units") { RelativeTimeUnitsExample() },
        Example("Locale and time zone") { RelativeTimeLocaleExample() },
    ),
)
