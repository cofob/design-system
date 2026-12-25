package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfHeading
import dev.cofob.design.CfLink
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfEmojiContent
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.stickers.CfAnimatedEmoji
import dev.cofob.design.stickers.CfAnimatedStickerModel
import dev.cofob.design.stickers.CfStickerPlayback

private val heart = CfAnimatedStickerModel(
    src = "https://sticks.cfb.wtf/telegram-emoji/2764.original.4b77f33d0324.tgs",
    firstFrameSrc = "https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp",
)



@Composable
fun AnimatedEmojiExample() {
    Text(
        buildAnnotatedString {
            append("Thank you ")
            appendInlineContent("heart", "heart")
        },
        inlineContent = mapOf("heart" to cfEmojiContent { CfAnimatedEmoji(heart, contentDescription = null) }),
    )
}

@Composable
fun AnimatedEmojiTintExample() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        CfLink("Support the project", onClick = {})
        Text(" ")
        CfAnimatedEmoji(heart, contentDescription = null, tint = CofobTheme.colors.accent)
    }
}

@Composable
fun AnimatedEmojiDecorativeExample() {
    CfHeading {
        Text("Favorites ")
        CfAnimatedEmoji(heart, contentDescription = null, tint = CofobTheme.colors.textStrong)
    }
}

@Composable
fun AnimatedEmojiStaticExample() {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("12 likes ")
        CfAnimatedEmoji(heart, "heart", playback = CfStickerPlayback.Static, tint = CofobTheme.colors.text)
    }
}

@Composable
fun AnimatedEmojiSizeExample() {
    CfAnimatedEmoji(heart, "heart", Modifier.requiredSize(48.dp), tint = CofobTheme.colors.text)
}

val AnimatedEmojiPage = Page(
    "AnimatedEmoji",
    listOf(
        Example("Basic") { AnimatedEmojiExample() },
        Example("Text color") { AnimatedEmojiTintExample() },
        Example("Decorative") { AnimatedEmojiDecorativeExample() },
        Example("First frame only") { AnimatedEmojiStaticExample() },
        Example("Size") { AnimatedEmojiSizeExample() },
    ),
    loadsImages = true,
)
