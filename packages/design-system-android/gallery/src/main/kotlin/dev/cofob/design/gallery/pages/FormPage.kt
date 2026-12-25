package dev.cofob.design.gallery.pages

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import dev.cofob.design.CfButton
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfForm
import dev.cofob.design.CfFormError
import dev.cofob.design.CfOption
import dev.cofob.design.CfSelect
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun FormExample() {
    val slug = rememberTextFieldState("field notes")
    var error by remember { mutableStateOf<String?>(null) }
    CfForm {
        CfTextField(slug, label = "Project address", required = true, error = error)
        CfButton(onClick = { error = if (" " in slug.text) "Remove the spaces." else null }) { Text("Create") }
    }
}

@Composable
fun FormServerExample() {
    val email = rememberTextFieldState("mira@example.com")
    var error by remember { mutableStateOf<String?>(null) }
    var pending by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    CfForm {
        CfTextField(
            email,
            Modifier.semantics { contentType = ContentType.EmailAddress },
            label = "Email",
            required = true,
            error = error,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
        )
        CfButton(
            loading = pending,
            onClick = {
                scope.launch {
                    pending = true
                    delay(600)
                    error = if (email.text == "mira@example.com") "This address has an account." else null
                    pending = false
                }
            },
        ) {
            Text(if (pending) "Creating account" else "Create account")
        }
    }
}

private val plans = listOf(CfOption("free", "Free"), CfOption("team", "Team"))

@Composable
fun FormSummaryExample() {
    var plan by remember { mutableStateOf<String?>(null) }
    var accepted by remember { mutableStateOf(false) }
    val nickname = remember { FocusRequester() }
    val errors = listOf(
        CfFormError("Enter another nickname. This one is taken.", nickname),
        CfFormError("Select a plan."),
        CfFormError("Accept the terms."),
    )
    CfForm(summary = "Correct these fields", errors = errors) {
        CfTextField(
            rememberTextFieldState("mira"),
            Modifier.focusRequester(nickname),
            label = "Nickname",
            error = errors[0].message,
        )
        CfSelect(plans, plan, { plan = it }, label = "Plan", placeholder = "Select a plan", error = errors[1].message)
        CfCheckbox(accepted, { accepted = it }, label = "I accept the terms", error = errors[2].message)
        CfButton(onClick = {}) { Text("Join") }
    }
}

val FormPage = Page(
    "Form",
    listOf(
        Example("Basic") { FormExample() },
        Example("Errors from a server") { FormServerExample() },
        Example("Error summary") { FormSummaryExample() },
    ),
)
