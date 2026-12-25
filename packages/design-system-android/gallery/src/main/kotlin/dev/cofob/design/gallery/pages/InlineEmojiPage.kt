package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.text.buildAnnotatedString
import dev.cofob.design.CfHeading
import dev.cofob.design.CfInlineEmoji
import dev.cofob.design.CfLink
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfEmojiContent
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.stickers.rememberCfStickerPainter

@Composable
private fun fox() = rememberCfStickerPainter("https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp")



@Composable
fun InlineEmojiExample() {
    val fox = fox()
    Text(
        buildAnnotatedString {
            append("The ")
            appendInlineContent("fox", "fox")
            append(" is in the garden.")
        },
        inlineContent = mapOf("fox" to cfEmojiContent { fox?.let { CfInlineEmoji(it, contentDescription = null) } }),
    )
}

@Composable
fun InlineEmojiDecorativeExample() {
    CfHeading {
        Text("Fox ")
        fox()?.let { CfInlineEmoji(it, contentDescription = null) }
    }
}

@Composable
fun InlineEmojiTintExample() {
    val heart = rememberCfStickerPainter("https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp")
    val color = CofobTheme.colors.accent
    Row(verticalAlignment = Alignment.CenterVertically) {
        CfLink("Support the project", onClick = {})
        Text(" ")
        heart?.let { CfInlineEmoji(it, contentDescription = null, tint = color) }
    }
}

val InlineEmojiPage = Page(
    "InlineEmoji",
    listOf(
        Example("Basic") { InlineEmojiExample() },
        Example("Decorative") { InlineEmojiDecorativeExample() },
        Example("Text color") { InlineEmojiTintExample() },
    ),
    loadsImages = true,
)
