package dev.cofob.design.gallery.pages

import androidx.compose.runtime.Composable
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.mouse
import dev.cofob.design.stickers.CfAnimatedSticker
import dev.cofob.design.stickers.CfAnimatedStickerModel
import dev.cofob.design.stickers.CfStickerPlayback

private val mouse = CfAnimatedStickerModel(
    src = "https://sticks.cfb.wtf/animated-chris/001.original.459faa042b14.tgs",
    firstFrameSrc = "https://sticks.cfb.wtf/animated-chris/001.first-frame.b3810a6e15e8.webp",
)



@Composable
fun AnimatedStickerExample() {
    CfAnimatedSticker(mouse, "A mouse straightens its tie")
}

@Composable
fun AnimatedStickerStaticExample() {
    CfAnimatedSticker(mouse, "A mouse", playback = CfStickerPlayback.Static)
}

@Composable
fun AnimatedStickerWebpExample() {
    CfAnimatedSticker(
        CfAnimatedStickerModel("https://sticks.cfb.wtf/animated-chris/001.animated.051e3a5b9e37.webp"),
        "A mouse straightens its tie",
    )
}

@Composable
fun AnimatedStickerPlaceholderExample() {
    // Visible until the files are there.
    CfAnimatedSticker(CfAnimatedStickerModel("https://sticks.cfb.wtf/"), "A mouse", placeholder = mouse())
}

val AnimatedStickerPage = Page(
    "AnimatedSticker",
    listOf(
        Example("Basic") { AnimatedStickerExample() },
        Example("First frame only") { AnimatedStickerStaticExample() },
        Example("Animated WebP") { AnimatedStickerWebpExample() },
        Example("Placeholder") { AnimatedStickerPlaceholderExample() },
    ),
    loadsImages = true,
)
