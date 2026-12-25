package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfSize
import dev.cofob.design.cfLinkStyles
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.label

@Composable
fun CheckboxExample() {
    var archived by remember { mutableStateOf(false) }
    CfCheckbox(archived, { archived = it }, label = "Include archived notes")
}

@Composable
fun CheckboxDescriptionExample() {
    var drafts by remember { mutableStateOf(true) }
    CfCheckbox(drafts, { drafts = it }, label = "Include drafts", description = "Show notes that are not published.")
}

@Composable
fun CheckboxErrorExample() {
    var accepted by remember { mutableStateOf(false) }
    CfCheckbox(
        accepted,
        { accepted = it },
        label = "I accept the privacy policy",
        error = if (accepted) null else "Accept the policy to continue.",
    )
}

@Composable
fun CheckboxLinkExample() {
    var accepted by remember { mutableStateOf(false) }
    CfCheckbox(accepted, { accepted = it }) {
        Text(
            buildAnnotatedString {
                append("I accept the ")
                withLink(LinkAnnotation.Url("https://example.com/terms/", cfLinkStyles())) { append("terms of use") }
            },
        )
    }
}

@Composable
fun CheckboxSizesExample() {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
        CfSize.entries.forEach { size ->
            var checked by remember { mutableStateOf(true) }
            CfCheckbox(checked, { checked = it }, label = size.label, size = size)
        }
    }
}

@Composable
fun CheckboxStateExample() {
    var confirmed by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfCheckbox(confirmed, { confirmed = it }, label = "I saved the recovery codes")
        CfButton(onClick = {}, enabled = confirmed) { Text("Continue") }
    }
}

@Composable
fun CheckboxSelectAllExample() {
    var inbox by remember { mutableStateOf(true) }
    var projects by remember { mutableStateOf(false) }
    Column {
        CfCheckbox(
            inbox && projects,
            {
                inbox = it
                projects = it
            },
            label = "All folders",
            indeterminate = inbox != projects,
        )
        CfCheckbox(inbox, { inbox = it }, label = "Inbox")
        CfCheckbox(projects, { projects = it }, label = "Projects")
    }
}

@Composable
fun CheckboxDisabledExample() {
    Column {
        CfCheckbox(true, {}, label = "On", enabled = false)
        CfCheckbox(false, {}, label = "Off", enabled = false)
    }
}

val CheckboxPage = Page(
    "Checkbox",
    listOf(
        Example("Basic") { CheckboxExample() },
        Example("Description") { CheckboxDescriptionExample() },
        Example("With an error") { CheckboxErrorExample() },
        Example("Link in the label") { CheckboxLinkExample() },
        Example("Sizes") { CheckboxSizesExample() },
        Example("State") { CheckboxStateExample() },
        Example("Select all") { CheckboxSelectAllExample() },
        Example("Disabled") { CheckboxDisabledExample() },
    ),
    control = true,
)
