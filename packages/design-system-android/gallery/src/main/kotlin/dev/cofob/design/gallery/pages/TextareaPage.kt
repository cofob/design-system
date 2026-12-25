package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextarea
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun TextareaExample() {
    CfTextarea(rememberTextFieldState(), label = "Comment")
}

@Composable
fun TextareaHintExample() {
    CfTextarea(
        rememberTextFieldState("Fixes keyboard focus in the menu."),
        label = "Release notes",
        rows = 6,
        hint = "Markdown is supported.",
    )
}

@Composable
fun TextareaErrorExample() {
    CfTextarea(rememberTextFieldState(), label = "Reason", error = "Describe the problem.")
}

@Composable
fun TextareaSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTextarea(rememberTextFieldState(), label = "Small", size = CfSize.Sm, rows = 2)
        CfTextarea(rememberTextFieldState(), label = "Medium", size = CfSize.Md, rows = 2)
        CfTextarea(rememberTextFieldState(), label = "Large", size = CfSize.Lg, rows = 2)
    }
}

@Composable
fun TextareaCounterExample() {
    CfTextarea(rememberTextFieldState(), label = "Summary", maxLength = 160, showCount = true)
}

@Composable
fun TextareaAutosizeExample() {
    CfTextarea(rememberTextFieldState(), label = "Message", rows = 2, maxRows = 6)
}

@Composable
fun TextareaStateExample() {
    val text = rememberTextFieldState("mira@example.com")
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfTextarea(text, label = "Recipients", hint = "One address on each line.")
        Text("Recipients: ${text.text.lines().count { it.isNotEmpty() }}")
    }
}

val TextareaPage = Page(
    "Textarea",
    listOf(
        Example("Basic") { TextareaExample() },
        Example("Hint and default value") { TextareaHintExample() },
        Example("With an error") { TextareaErrorExample() },
        Example("Sizes") { TextareaSizesExample() },
        Example("Character counter") { TextareaCounterExample() },
        Example("Grows with the text") { TextareaAutosizeExample() },
        Example("State") { TextareaStateExample() },
    ),
    control = true,
)
