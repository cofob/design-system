package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.stickers.CfAnimatedSticker
import dev.cofob.design.stickers.CfAnimatedStickerModel
import dev.cofob.design.stickers.CfAnimatedStickerToggle

@Composable
fun AnimatedStickerToggleExample() {
    CfAnimatedStickerToggle()
}

@Composable
fun AnimatedStickerToggleLabelExample() {
    CfAnimatedStickerToggle(label = "Play stickers", description = "Turn this off to show the first frame.")
}

@Composable
fun AnimatedStickerToggleSizesExample() {
    Wrap {
        CfAnimatedStickerToggle(label = "Small", size = CfSize.Sm)
        CfAnimatedStickerToggle(label = "Medium", size = CfSize.Md)
        CfAnimatedStickerToggle(label = "Large", size = CfSize.Lg)
    }
}

@Composable
fun AnimatedStickerToggleStickerExample() {
    val mouse = CfAnimatedStickerModel(
        src = "https://sticks.cfb.wtf/animated-chris/001.original.459faa042b14.tgs",
        firstFrameSrc = "https://sticks.cfb.wtf/animated-chris/001.first-frame.b3810a6e15e8.webp",
    )
    Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(16.dp), Alignment.CenterHorizontally) {
        CfAnimatedSticker(mouse, "A mouse straightens its tie")
        CfAnimatedStickerToggle(label = "Animate the mouse")
    }
}

@Composable
fun AnimatedStickerToggleControlledExample() {
    var enabled by remember { mutableStateOf(true) }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        CfAnimatedStickerToggle(label = "Sticker motion", checked = enabled, onCheckedChange = { enabled = it })
        Text(if (enabled) "On" else "Off")
    }
}

val AnimatedStickerTogglePage = Page(
    "AnimatedStickerToggle",
    listOf(
        Example("Basic") { AnimatedStickerToggleExample() },
        Example("Label and description") { AnimatedStickerToggleLabelExample() },
        Example("Sizes") { AnimatedStickerToggleSizesExample() },
        Example("With a sticker") { AnimatedStickerToggleStickerExample() },
        Example("Controlled") { AnimatedStickerToggleControlledExample() },
    ),
    loadsImages = true,
)
