package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfForm
import dev.cofob.design.CfTagsInput
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun TagsInputExample() {
    var topics by remember { mutableStateOf(listOf("Design", "Code")) }
    CfTagsInput(topics, { topics = it }, label = "Topics", placeholder = "Add a topic")
}

@Composable
fun TagsInputHintExample() {
    var skills by remember { mutableStateOf(listOf("TypeScript")) }
    CfTagsInput(
        skills,
        { skills = it },
        label = "Skills",
        required = true,
        hint = "Separate the skills with commas.",
    )
}

@Composable
fun TagsInputValidationExample() {
    var people by remember { mutableStateOf(emptyList<String>()) }
    CfTagsInput(
        people,
        { people = it },
        label = "Invite people",
        validate = { if ("@" in it) null else "$it is not an email address." },
        keyboardType = KeyboardType.Email,
    )
}

@Composable
fun TagsInputMaxExample() {
    var hashtags by remember { mutableStateOf(listOf("travel", "food")) }
    CfTagsInput(hashtags, { hashtags = it }, label = "Hashtags", hint = "Up to 3.", max = 3)
}

@Composable
fun TagsInputStatesExample() {
    var keywords by remember { mutableStateOf(emptyList<String>()) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTagsInput(
            keywords,
            { keywords = it },
            label = "Keywords",
            error = if (keywords.isEmpty()) "Add at least one keyword." else null,
        )
        CfTagsInput(listOf("English", "Estonian"), {}, label = "Languages", enabled = false)
    }
}

@Composable
fun TagsInputFormExample() {
    var skills by remember { mutableStateOf(listOf("TypeScript")) }
    CfForm {
        CfTagsInput(skills, { skills = it }, label = "Skills", hint = "Separate the skills with commas.", required = true)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            CfButton(onClick = {}) { Text("Save") }
            CfButton(onClick = { skills = listOf("TypeScript") }, variant = CfButtonVariant.Secondary) { Text("Reset") }
        }
    }
}

val TagsInputPage = Page(
    "TagsInput",
    listOf(
        Example("Basic") { TagsInputExample() },
        Example("Hint") { TagsInputHintExample() },
        Example("Validation") { TagsInputValidationExample() },
        Example("Maximum") { TagsInputMaxExample() },
        Example("States") { TagsInputStatesExample() },
        Example("In a form") { TagsInputFormExample() },
    ),
    control = true,
)
