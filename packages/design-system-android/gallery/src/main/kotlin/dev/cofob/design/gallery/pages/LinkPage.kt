package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfLink
import dev.cofob.design.CfLinkUnderline
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfLinkStyles
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun LinkExample() {
    Text(
        buildAnnotatedString {
            append("Read the ")
            withLink(LinkAnnotation.Url("https://design.cofob.dev/installation/", cfLinkStyles())) {
                append("installation guide")
            }
            append(".")
        },
    )
}

@Composable
fun LinkExternalExample() {
    CfLink("WCAG 2.2", url = "https://www.w3.org/TR/WCAG22/")
}

@Composable
fun LinkUnderlineExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(32.dp)) {
        CfLink("Blog", onClick = {}, underline = CfLinkUnderline.Always)
        CfLink("Projects", onClick = {}, underline = CfLinkUnderline.Hover)
        CfLink("About", onClick = {}, underline = CfLinkUnderline.None)
    }
}

@Composable
fun LinkQuietExample() {
    Text(
        buildAnnotatedString {
            append("Written by ")
            withLink(LinkAnnotation.Clickable("mira", cfLinkStyles(quiet = true)) {}) { append("Mira") }
            append(".")
        },
        color = CofobTheme.colors.textMuted,
    )
}

val LinkPage = Page(
    "Link",
    listOf(
        Example("Basic") { LinkExample() },
        Example("External") { LinkExternalExample() },
        Example("Underline") { LinkUnderlineExample() },
        Example("Quiet") { LinkQuietExample() },
    ),
)
