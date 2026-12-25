package dev.cofob.design.gallery.pages

import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfLink
import dev.cofob.design.CfPlacement
import dev.cofob.design.CfTooltip
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun TooltipExample() {
    CfTooltip("Archived notes stay searchable") {
        CfIconButton(onClick = {}, label = "Archive note") { Icon(Icons.Archive, contentDescription = null) }
    }
}

@Composable
fun TooltipPlacementExample() {
    Wrap {
        CfPlacement.entries.forEach {
            CfTooltip("Placement: ${it.name}", placement = it) {
                CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text(it.name) }
            }
        }
    }
}

@Composable
fun TooltipDelayExample() {
    Wrap {
        CfTooltip("Opens at once", delayMillis = 0) { CfLink("Status", onClick = {}) }
        CfTooltip("Opens after 2 seconds", delayMillis = 2000) { CfLink("Changelog", onClick = {}) }
    }
}

val TooltipPage = Page(
    "Tooltip",
    listOf(
        Example("Basic") { TooltipExample() },
        Example("Placement") { TooltipPlacementExample() },
        Example("Delay") { TooltipDelayExample() },
    ),
)
