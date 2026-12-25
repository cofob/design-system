package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfSize
import dev.cofob.design.CfTag
import dev.cofob.design.CfTextField
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.label

@Composable
fun TagExample() {
    CfTag("design")
}

@Composable
fun TagTonesExample() {
    Wrap {
        CfTag("design")
        CfTag("typography", tone = CfTone.Accent)
        CfTag("documentation", tone = CfTone.Info)
        CfTag("stable", tone = CfTone.Success)
        CfTag("deprecated", tone = CfTone.Warning)
        CfTag("security", tone = CfTone.Danger)
    }
}

@Composable
fun TagSizesExample() {
    Wrap {
        CfSize.entries.forEach { CfTag(it.label, size = it) }
    }
}

@Composable
fun TagRemovableExample() {
    var topics by remember { mutableStateOf(listOf("layout", "color", "motion")) }
    Wrap {
        topics.forEach { topic -> CfTag(topic, onRemove = { topics = topics - topic }) }
    }
}

@Composable
fun TagInputExample() {
    var tags by remember { mutableStateOf(listOf("release")) }
    val input = rememberTextFieldState()
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfTextField(
            input,
            label = "Add a tag",
            hint = "Press Done to add it.",
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
            onKeyboardAction = {
                val tag = input.text.trim().toString()
                if (tag.isNotEmpty() && tag !in tags) tags = tags + tag
                input.clearText()
            },
        )
        Wrap {
            tags.forEach { tag -> CfTag(tag, tone = CfTone.Accent, onRemove = { tags = tags - tag }) }
        }
    }
}

val TagPage = Page(
    "Tag",
    listOf(
        Example("Basic") { TagExample() },
        Example("Tones") { TagTonesExample() },
        Example("Sizes") { TagSizesExample() },
        Example("Removable") { TagRemovableExample() },
        Example("With an input") { TagInputExample() },
    ),
    control = true,
)
