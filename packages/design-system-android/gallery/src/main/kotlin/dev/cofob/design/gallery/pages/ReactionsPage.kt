package dev.cofob.design.gallery.pages

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfEmojiPicker
import dev.cofob.design.CfEmojiPickerGroup
import dev.cofob.design.CfEmojiPickerItem
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfIconButtonSize
import dev.cofob.design.CfPopover
import dev.cofob.design.CfReaction
import dev.cofob.design.CfReactions
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.heart

@Composable
fun ReactionsExample() {
    var items by remember {
        mutableStateOf(
            listOf(
                CfReaction("thumbs-up", "Thumbs up", "👍", 3, selected = true, title = "Ada, Noor, and you"),
                CfReaction("party", "Party", "🎉", 1, title = "Ada"),
            ),
        )
    }
    CfReactions(
        items,
        onToggle = { id ->
            items = items.map {
                if (it.id != id) return@map it
                val count = if (it.selected) it.count - 1 else it.count + 1
                CfReaction(it.id, it.label, count, !it.selected, it.title, it.icon)
            }
        },
    )
}

@Composable
fun ReactionsReadOnlyExample() {
    CfReactions(
        listOf(CfReaction("heart", "Heart", 12) { Image(heart(), contentDescription = null, Modifier.size(18.dp)) }),
        label = "Reactions to the photo",
    )
}

@Composable
fun ReactionsAddExample() {
    val emoji = listOf(
        CfEmojiPickerItem("thumbs-up", "Thumbs up", "👍"),
        CfEmojiPickerItem("eyes", "Eyes", "👀"),
        CfEmojiPickerItem("party", "Party", "🎉"),
    )
    var chosen by remember { mutableStateOf(emptyList<CfEmojiPickerItem>()) }
    var open by remember { mutableStateOf(false) }
    CfReactions(
        chosen.map { CfReaction(it.id, it.label, 1, selected = true, icon = it.icon) },
        label = "Reactions to the plan",
        onToggle = { id -> chosen = chosen.filter { it.id != id } },
        trailing = {
            Box {
                CfIconButton({ open = true }, "Add a reaction", variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Xs) {
                    Icon(Icons.SmilePlus, contentDescription = null)
                }
                CfPopover(open, { open = false }) {
                    CfEmojiPicker(
                        listOf(CfEmojiPickerGroup("emoji", "Emoji", emoji)),
                        onSelect = { item ->
                            open = false
                            if (item !in chosen) chosen += item
                        },
                    )
                }
            }
        },
    )
}

val ReactionsPage = Page(
    "Reactions",
    listOf(
        Example("Basic") { ReactionsExample() },
        Example("Read-only") { ReactionsReadOnlyExample() },
        Example("Add a reaction") { ReactionsAddExample() },
    ),
)
