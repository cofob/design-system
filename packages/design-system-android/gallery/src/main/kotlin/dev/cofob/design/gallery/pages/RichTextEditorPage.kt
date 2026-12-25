package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.input.insert
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCodeBlock
import dev.cofob.design.CfRichText
import dev.cofob.design.CfRichTextEditor
import dev.cofob.design.CfSize
import dev.cofob.design.cfRichTextEditorLabels
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.markdown.cfRichTextFromMarkdown
import dev.cofob.design.markdown.toMarkdown
import dev.cofob.design.rememberCfRichTextState
import java.time.LocalDate

@Composable
fun RichTextEditorExample() {
    CfRichTextEditor(rememberCfRichTextState(), "Note", placeholder = "Write a note")
}

@Composable
fun RichTextEditorMarkdownExample() {
    val plan = cfRichTextFromMarkdown(
        """
        ## Release plan

        - Write the **notes**
        - Publish the package

        See the [guide](https://example.com/guide).
        """.trimIndent(),
    )
    val state = rememberCfRichTextState(plan)
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfRichTextEditor(state, "Plan")
        CfCodeBlock(state.value.toMarkdown(), language = "markdown", copyable = false)
    }
}

@Composable
fun RichTextEditorHtmlExample() {
    val state = rememberCfRichTextState(cfRichTextFromMarkdown("Use the **latest** version."))
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfRichTextEditor(state, "Answer")
        CfCodeBlock(state.value.toHtml(), language = "html", copyable = false)
    }
}

@Composable
fun RichTextEditorFormExample() {
    val report = rememberCfRichTextState()
    var error by remember { mutableStateOf<String?>(null) }
    var status by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfRichTextEditor(
            report,
            "Report",
            hint = "Describe the problem in at least 20 characters.",
            error = error,
            maxLength = 500,
            required = true,
        )
        Wrap {
            CfButton({
                val length = report.text.length
                error = if (length < 20) "The report is too short." else null
                status = if (length < 20) "" else "Sent $length characters"
            }) { Text("Send") }
            CfButton({ report.setValue(CfRichText()) }, variant = CfButtonVariant.Secondary) { Text("Reset") }
        }
        if (status.isNotEmpty()) Text(status)
    }
}

@Composable
fun RichTextEditorCommentExample() {
    CfRichTextEditor(rememberCfRichTextState(), "Comment", size = CfSize.Sm, maxLength = 280) {
        Bold()
        Italic()
        Code()
        Link()
        BulletList()
    }
}

@Composable
fun RichTextEditorToolbarExample() {
    CfRichTextEditor(rememberCfRichTextState(), "Article") {
        Headings(levels = listOf(2, 3))
        Bold()
        Italic()
        Link()
        BulletList()
        OrderedList()
        Undo()
        Redo()
    }
}

@Composable
fun RichTextEditorCustomButtonExample() {
    val state = rememberCfRichTextState()
    CfRichTextEditor(state, "Journal") {
        Bold()
        Italic()
        Tool({ state.insert(LocalDate.now().toString()) }, "Insert date") { Icon(Icons.Calendar, contentDescription = null, Modifier.size(16.dp)) }
    }
}

@Composable
fun RichTextEditorNoToolbarExample() {
    CfRichTextEditor(rememberCfRichTextState(), "Message", hint = "Keyboard shortcuts work.", toolbar = null)
}

@Composable
fun RichTextEditorCommandsExample() {
    val issue = rememberCfRichTextState()
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfRichTextEditor(issue, "Issue")
        Wrap {
            CfButton(
                { issue.insert(cfRichTextFromMarkdown("## Steps\n\nOpen the page.\n\n## Result\n\nThe page is empty.")) },
                variant = CfButtonVariant.Secondary,
            ) { Text("Insert template") }
            CfButton({ issue.setValue(CfRichText()) }, variant = CfButtonVariant.Secondary) { Text("Clear") }
        }
    }
}

@Composable
fun RichTextEditorReadOnlyExample() {
    CfRichTextEditor(
        rememberCfRichTextState(cfRichTextFromMarkdown("Read the **terms** before you start.")),
        "Terms",
        readOnly = true,
    )
}

@Composable
fun RichTextEditorDisabledExample() {
    CfRichTextEditor(rememberCfRichTextState(cfRichTextFromMarkdown("Locked by the **owner**.")), "Summary", enabled = false)
}

@Composable
fun RichTextEditorSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        for ((label, size) in listOf("Small" to CfSize.Sm, "Medium" to CfSize.Md, "Large" to CfSize.Lg)) {
            CfRichTextEditor(rememberCfRichTextState(CfRichText("Text")), label, size = size) {
                Bold()
                Italic()
                Link()
            }
        }
    }
}

@Composable
fun RichTextEditorHeightExample() {
    CfRichTextEditor(rememberCfRichTextState(), "Change log", minHeight = 80.dp, maxHeight = 192.dp)
}

@Composable
fun RichTextEditorLinksExample() {
    val contacts = cfRichTextFromMarkdown("[Chat](irc://irc.example.com/help)")
    CfRichTextEditor(rememberCfRichTextState(contacts, linkProtocols = setOf("https", "irc")), "Contacts")
}

@Composable
fun RichTextEditorLabelsExample() {
    CfRichTextEditor(
        rememberCfRichTextState(),
        "Nachricht",
        labels = cfRichTextEditorLabels(
            toolbar = "Formatierung",
            bold = "Fett",
            italic = "Kursiv",
            link = "Link",
            apply = "Anwenden",
            remove = "Entfernen",
            open = "Öffnen",
            invalidUrl = "Gib eine gültige URL ein.",
        ),
    ) {
        Bold()
        Italic()
        Link()
    }
}

val RichTextEditorPage = Page(
    "RichTextEditor",
    listOf(
        Example("Basic") { RichTextEditorExample() },
        Example("Markdown value") { RichTextEditorMarkdownExample() },
        Example("HTML output") { RichTextEditorHtmlExample() },
        Example("In a form") { RichTextEditorFormExample() },
        Example("Limited formats") { RichTextEditorCommentExample() },
        Example("Toolbar items") { RichTextEditorToolbarExample() },
        Example("Custom toolbar button") { RichTextEditorCustomButtonExample() },
        Example("Without a toolbar") { RichTextEditorNoToolbarExample() },
        Example("Commands") { RichTextEditorCommandsExample() },
        Example("Read-only") { RichTextEditorReadOnlyExample() },
        Example("Disabled") { RichTextEditorDisabledExample() },
        Example("Sizes") { RichTextEditorSizesExample() },
        Example("Height") { RichTextEditorHeightExample() },
        Example("Link protocols") { RichTextEditorLinksExample() },
        Example("Translated labels") { RichTextEditorLabelsExample() },
    ),
)
