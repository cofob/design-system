package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.CfSticker
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.stickers.rememberCfStickerPainter

@Composable
fun StickerExample() {
    CfSticker("New")
}

@Composable
fun StickerTonesExample() {
    Wrap {
        CfSticker("Draft", tone = CfTone.Neutral)
        CfSticker("Featured")
        CfSticker("Beta", tone = CfTone.Info)
        CfSticker("Shipped", tone = CfTone.Success)
        CfSticker("Unstable", tone = CfTone.Warning)
        CfSticker("Removed", tone = CfTone.Danger)
    }
}

@Composable
fun StickerRotationExample() {
    Wrap {
        for (rotation in listOf(-6, -3, 0, 3, 6)) CfSticker("$rotation", rotation = rotation.toFloat())
    }
}

@Composable
fun StickerImageExample() {
    val fox = rememberCfStickerPainter("https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp")
    if (fox != null) CfSticker(fox, "A smiling fox")
}

val StickerPage = Page(
    "Sticker",
    listOf(
        Example("Basic") { StickerExample() },
        Example("Tones") { StickerTonesExample() },
        Example("Rotation") { StickerRotationExample() },
        Example("Image") { StickerImageExample() },
    ),
    loadsImages = true,
)
