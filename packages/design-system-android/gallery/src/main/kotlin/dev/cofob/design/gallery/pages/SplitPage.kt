package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfLink
import dev.cofob.design.CfNarrowSide
import dev.cofob.design.CfSidePosition
import dev.cofob.design.CfSplit
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Sample

@Composable
fun SplitExample() {
    CfSplit(
        side = {
            CfLink("Profile", onClick = {})
            CfLink("Security", onClick = {})
            CfLink("Billing", onClick = {})
        },
    ) {
        CfHeading("Profile", size = CfHeadingSize.Lg)
        Text("Other users see your name and photo.")
    }
}

@Composable
fun SplitEndExample() {
    CfSplit(
        side = {
            Text("Customer: Anna Berg")
            Text("Total: €48")
        },
        sidePosition = CfSidePosition.End,
        sideWidth = 256.dp,
    ) {
        Sample("Two books and a notebook.", Modifier.fillMaxWidth())
    }
}

@Composable
fun SplitNarrowSideExample() {
    CfSplit(
        side = { Text("Written by Ada in May", color = CofobTheme.colors.textMuted) },
        sidePosition = CfSidePosition.End,
        narrowSide = CfNarrowSide.Hidden,
    ) {
        Text("The old printer works again. It needed a new belt.")
    }
}

@Composable
fun SplitGapExample() {
    CfSplit(side = { Sample("Folders", Modifier.fillMaxWidth()) }, gap = CofobTheme.metrics.space2) {
        Sample("Messages", Modifier.fillMaxWidth())
    }
}

val SplitPage = Page(
    "Split",
    listOf(
        Example("Basic") { SplitExample() },
        Example("Details at the end") { SplitEndExample() },
        Example("Hidden on a narrow screen") { SplitNarrowSideExample() },
        Example("Gap") { SplitGapExample() },
    ),
)
