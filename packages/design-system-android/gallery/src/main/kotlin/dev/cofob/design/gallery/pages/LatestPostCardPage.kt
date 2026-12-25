package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfLatestPostCard
import dev.cofob.design.CfPost
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.lake

@Composable
fun LatestPostCardExample() {
    CfLatestPostCard(
        CfPost(
            "How to set up WireGuard",
            "Install the server, add a client, and check the connection.",
            published = "19 July 2026",
            readingTime = "4 min read",
        ),
        onClick = {},
    )
}

@Composable
fun LatestPostCardImageExample() {
    CfLatestPostCard(
        CfPost(
            "Photos from Lake Bled",
            "Twelve photos from July.",
            image = lake(),
            imageDescription = "A lake between two hills",
        ),
        onClick = {},
    )
}

@Composable
fun LatestPostCardEyebrowExample() {
    CfLatestPostCard(CfPost("Backup tool 2.0"), onClick = {}, eyebrow = "New project")
}

val LatestPostCardPage = Page(
    "LatestPostCard",
    listOf(
        Example("Basic") { LatestPostCardExample() },
        Example("With an image") { LatestPostCardImageExample() },
        Example("Eyebrow") { LatestPostCardEyebrowExample() },
    ),
)
