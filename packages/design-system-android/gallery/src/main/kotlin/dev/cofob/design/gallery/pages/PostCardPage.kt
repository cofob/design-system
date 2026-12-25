package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfHeading
import dev.cofob.design.CfPost
import dev.cofob.design.CfPostCard
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.lake

@Composable
fun PostCardExample() {
    CfPostCard(
        CfPost("How to set up WireGuard", "Install the server, add a client, and check the connection."),
        onClick = {},
    )
}

@Composable
fun PostCardDetailsExample() {
    CfPostCard(
        CfPost(
            "Photos from Lake Bled",
            published = "19 July 2026",
            updated = "21 July 2026",
            readingTime = "4 min read",
            tags = listOf("travel", "photos"),
            image = lake(),
        ),
        onClick = {},
    )
}

@Composable
fun PostCardListExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfHeading("Recent posts")
        CfPostCard(CfPost("How I test backups", published = "2 July 2026"), onClick = {})
        CfPostCard(CfPost("How to subset a font", published = "8 June 2026"), onClick = {})
    }
}

val PostCardPage = Page(
    "PostCard",
    listOf(
        Example("Basic") { PostCardExample() },
        Example("Image, dates and tags") { PostCardDetailsExample() },
        Example("In a list") { PostCardListExample() },
    ),
)
