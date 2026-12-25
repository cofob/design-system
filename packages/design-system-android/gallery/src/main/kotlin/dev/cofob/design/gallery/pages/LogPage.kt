package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfLog
import dev.cofob.design.CfLogLine
import dev.cofob.design.CfLogTone
import dev.cofob.design.CfPanel
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset
import java.util.Locale

private val serverLines = listOf(
    CfLogLine(1, "Listening on port 8080", Instant.parse("2026-07-14T08:41:07Z"), "info"),
    CfLogLine(2, "Connected to the database", Instant.parse("2026-07-14T08:41:09Z"), "debug"),
    CfLogLine(3, "The queue has 1200 jobs", Instant.parse("2026-07-14T08:42:30Z"), "warn"),
    CfLogLine(4, "Could not send the email to anna@example.com", Instant.parse("2026-07-14T08:42:31Z"), "error"),
)

@Composable
fun LogExample() {
    CfLog(serverLines, label = "Server log", timeZone = ZoneOffset.UTC)
}

@Composable
fun LogNewLinesExample() {
    var count by remember { mutableIntStateOf(12) }
    val lines = List(count) { CfLogLine(it, "Copied file ${it + 1}") }
    CfLog(lines, label = "Copied files", modifier = Modifier.height(160.dp))
    CfButton({ count++ }, Modifier.padding(top = 8.dp)) { Text("Copy a file") }
}

@Composable
fun LogSearchExample() {
    CfLog(serverLines, label = "Log with search results", query = "email", timeZone = ZoneOffset.UTC)
}

@Composable
fun LogOutputExample() {
    val lines = listOf(
        CfLogLine(1, "> npm run build", tone = CfLogTone.Muted),
        CfLogLine(2, "Built 214 files in 3 s"),
        CfLogLine(3, "The image cover.png is larger than 1 MB", tone = CfLogTone.Warning),
        CfLogLine(4, "> npm run deploy", tone = CfLogTone.Muted),
        CfLogLine(5, "The token has expired", tone = CfLogTone.Danger),
    )
    CfPanel(Modifier.height(224.dp), title = "Console", padded = false, scrollable = false) {
        CfLog(lines, label = "Output", announce = true, bordered = false)
    }
}

@Composable
fun LogLocaleExample() {
    val lines = listOf(CfLogLine(1, "سرور شروع به کار کرد", Instant.parse("2026-07-14T08:41:07Z")))
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        CfLog(lines, label = "گزارش سرور", timeZone = ZoneId.of("Asia/Tehran"), locale = Locale.forLanguageTag("fa"))
    }
}

val LogPage = Page(
    "Log",
    listOf(
        Example("Basic") { LogExample() },
        Example("New lines") { LogNewLinesExample() },
        Example("Search") { LogSearchExample() },
        Example("Command output") { LogOutputExample() },
        Example("Locale and time zone") { LogLocaleExample() },
    ),
)
