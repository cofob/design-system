package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfStatusIndicator
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun StatusIndicatorExample() {
    CfStatusIndicator("Operational", tone = CfTone.Success)
}

@Composable
fun StatusIndicatorTonesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfStatusIndicator("Paused")
        CfStatusIndicator("Selected", tone = CfTone.Accent)
        CfStatusIndicator("Maintenance", tone = CfTone.Info)
        CfStatusIndicator("Operational", tone = CfTone.Success)
        CfStatusIndicator("Degraded", tone = CfTone.Warning)
        CfStatusIndicator("Down", tone = CfTone.Danger)
    }
}

@Composable
fun StatusIndicatorAnimatedExample() {
    CfStatusIndicator("Live", tone = CfTone.Danger, animated = true)
}

val StatusIndicatorPage = Page(
    "StatusIndicator",
    listOf(
        Example("Basic") { StatusIndicatorExample() },
        Example("Tones") { StatusIndicatorTonesExample() },
        Example("Animated") { StatusIndicatorAnimatedExample() },
    ),
)
