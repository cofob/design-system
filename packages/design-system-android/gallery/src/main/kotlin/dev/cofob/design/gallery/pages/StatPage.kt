package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCard
import dev.cofob.design.CfLink
import dev.cofob.design.CfSize
import dev.cofob.design.CfStat
import dev.cofob.design.CfTone
import dev.cofob.design.CfTrend
import dev.cofob.design.CfTrendDirection
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.label

@Composable
fun StatExample() {
    CfStat("Visitors", "12,480")
}

@Composable
fun StatUnitExample() {
    CfStat("Storage", "4.2", unit = "GB") { Text("of 10 GB") }
}

@Composable
fun StatTrendExample() {
    Wrap(24.dp) {
        val improvement = CfTrend("6 s", CfTrendDirection.Down, CfTone.Success)
        CfStat("Build time", "42 s", trend = improvement) { Text("vs last week") }
        CfStat("Error rate", "1.8%", trend = CfTrend("0.4%", CfTrendDirection.Up, CfTone.Danger)) { Text("vs last week") }
        CfStat("Open issues", "14", trend = CfTrend("0", CfTrendDirection.Flat, label = "Unchanged")) {
            Text("vs last week")
        }
    }
}

@Composable
fun StatSizesExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(24.dp), verticalAlignment = Alignment.Bottom) {
        CfSize.entries.forEach { CfStat(it.label, "128", size = it) }
    }
}

@Composable
fun StatCardsExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        CfCard(Modifier.weight(1f)) { CfStat("Notes", "312") { CfLink("All notes", onClick = {}) } }
        CfCard(Modifier.weight(1f)) { CfStat("Drafts", "7") { CfLink("All drafts", onClick = {}) } }
    }
}

val StatPage = Page(
    "Stat",
    listOf(
        Example("Basic") { StatExample() },
        Example("Unit and description") { StatUnitExample() },
        Example("Trends") { StatTrendExample() },
        Example("Sizes") { StatSizesExample() },
        Example("In cards") { StatCardsExample() },
    ),
)
