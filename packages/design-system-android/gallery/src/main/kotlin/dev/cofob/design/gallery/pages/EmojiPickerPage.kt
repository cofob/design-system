package dev.cofob.design.gallery.pages

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfEmojiPicker
import dev.cofob.design.CfEmojiPickerGroup
import dev.cofob.design.CfEmojiPickerItem
import dev.cofob.design.CfLink
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.heart

@Composable
fun EmojiPickerExample() {
    val groups = listOf(
        CfEmojiPickerGroup(
            "people",
            "People",
            listOf(
                CfEmojiPickerItem("smile", "Smile", "🙂", "happy"),
                CfEmojiPickerItem("laugh", "Laugh", "😄", "happy joke"),
                CfEmojiPickerItem("thumbs-up", "Thumbs up", "👍", "yes ok"),
            ),
        ),
        CfEmojiPickerGroup(
            "nature",
            "Nature",
            listOf(CfEmojiPickerItem("tree", "Tree", "🌳", "forest"), CfEmojiPickerItem("sun", "Sun", "☀️", "weather")),
        ),
    )
    var chosen by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfEmojiPicker(groups, { chosen = it.label })
        if (chosen.isNotEmpty()) Text(chosen)
    }
}

@Composable
fun EmojiPickerStickersExample() {
    CfEmojiPicker(
        listOf(
            CfEmojiPickerGroup(
                "hearts",
                "Hearts",
                listOf(CfEmojiPickerItem("heart", "Red heart") { Image(heart(), contentDescription = null, Modifier.fillMaxSize()) }),
                detail = { CfLink("Source", onClick = {}) },
            ),
        ),
        onSelect = {},
        size = CfSize.Lg,
        searchLabel = "Search stickers",
        emptyLabel = "No stickers found",
    )
}

val EmojiPickerPage = Page(
    "EmojiPicker",
    listOf(
        Example("Basic") { EmojiPickerExample() },
        Example("Stickers") { EmojiPickerStickersExample() },
    ),
)
