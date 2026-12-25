package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun TextExample() {
    Text("The menu keeps keyboard focus.")
}

@Composable
fun TextSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Small", style = CfTypography.textSm)
        Text("Medium", style = CfTypography.textMd)
        Text("Large", style = CfTypography.textLg)
    }
}

@Composable
fun TextTonesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Default")
        Text("Muted", color = CofobTheme.colors.textMuted)
        Text("Subtle", color = CofobTheme.colors.textSubtle)
    }
}

private const val SUMMARY =
    "The new version starts faster, keeps the scroll position, and shows the date of each change. " +
        "It also reads old configuration files, so you do not have to change them. Restart the server after the update."

@Composable
fun TextLinesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        (1..3).forEach { Text(SUMMARY, overflow = TextOverflow.Ellipsis, maxLines = it) }
    }
}

val TextPage = Page(
    "Text",
    listOf(
        Example("Basic") { TextExample() },
        Example("Sizes") { TextSizesExample() },
        Example("Tones") { TextTonesExample() },
        Example("Number of lines") { TextLinesExample() },
    ),
)
