package dev.cofob.examples.messenger.conversation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfEmojiPicker
import dev.cofob.design.CfEmojiPickerGroup
import dev.cofob.design.CfEmojiPickerItem
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfPlacement
import dev.cofob.design.CfPopover
import dev.cofob.design.CfSize
import dev.cofob.design.CfTab
import dev.cofob.design.CfTabs
import dev.cofob.examples.messenger.AppIcon
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.StickerPicture
import dev.cofob.examples.messenger.data.emojiGroups
import dev.cofob.examples.messenger.data.stickerGroups

private val stickers = stickerGroups.map { group ->
    val items = group.stickers.map { sticker ->
        CfEmojiPickerItem(sticker.id, sticker.label) { StickerPicture(sticker, Modifier.fillMaxSize(), animated = false) }
    }
    CfEmojiPickerGroup(group.id, group.label, items)
}

@Composable
fun EmojiButton(onEmoji: (String) -> Unit, onSticker: (String) -> Unit) = Box {
    var open by rememberSaveable { mutableStateOf(false) }
    CfIconButton({ open = true }, "Emoji and stickers", variant = CfButtonVariant.Ghost) { AppIcon(R.drawable.ic_smile) }
    CfPopover(open, { open = false }, placement = CfPlacement.Top) {
        CfTabs(
            listOf(
                CfTab("emoji", "Emoji") { CfEmojiPicker(emojiGroups, { onEmoji(it.id) }) },
                CfTab("stickers", "Stickers") {
                    val send = { item: CfEmojiPickerItem ->
                        open = false
                        onSticker(item.id)
                    }
                    CfEmojiPicker(stickers, send, size = CfSize.Lg, searchLabel = "Search stickers")
                },
            ),
            label = "Emoji and stickers",
        )
    }
}
