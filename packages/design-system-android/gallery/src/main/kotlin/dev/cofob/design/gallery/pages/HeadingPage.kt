package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun HeadingExample() {
    CfHeading("Release notes")
}

@Composable
fun HeadingLevelsExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        (1..6).forEach { CfHeading("Level $it", level = it) }
    }
}

@Composable
fun HeadingSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfHeading("Small", size = CfHeadingSize.Sm)
        CfHeading("Medium", size = CfHeadingSize.Md)
        CfHeading("Large", size = CfHeadingSize.Lg)
        CfHeading("Extra large", size = CfHeadingSize.Xl)
        CfHeading("2x large", size = CfHeadingSize.Xxl)
    }
}

@Composable
fun HeadingLinesExample() {
    CfHeading(
        "Moving a photo archive of twenty years from old disks to a new server",
        Modifier.widthIn(max = 320.dp),
        size = CfHeadingSize.Lg,
        maxLines = 2,
    )
}

val HeadingPage = Page(
    "Heading",
    listOf(
        Example("Basic") { HeadingExample() },
        Example("Levels") { HeadingLevelsExample() },
        Example("Sizes") { HeadingSizesExample() },
        Example("Number of lines") { HeadingLinesExample() },
    ),
)
