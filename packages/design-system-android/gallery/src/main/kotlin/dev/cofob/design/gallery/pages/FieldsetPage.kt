package dev.cofob.design.gallery.pages

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfFieldset
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun FieldsetExample() {
    CfFieldset("Address", description = "We send the invoice to this address.") {
        CfTextField(
            rememberTextFieldState(),
            Modifier.semantics { contentType = ContentType.AddressStreet },
            label = "Street",
        )
        CfTextField(
            rememberTextFieldState(),
            Modifier.semantics { contentType = ContentType.AddressLocality },
            label = "City",
        )
    }
}

@Composable
fun FieldsetErrorExample() {
    CfFieldset("Contact", error = "Enter an email address or a phone number.") {
        CfTextField(
            rememberTextFieldState(),
            label = "Work email",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
        )
        CfTextField(
            rememberTextFieldState(),
            label = "Phone",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
        )
    }
}

@Composable
fun FieldsetDisabledExample() {
    CfFieldset("Custom domain", description = "Your plan has no custom domain.", enabled = false) {
        CfTextField(rememberTextFieldState(), label = "Domain")
        CfCheckbox(false, {}, label = "Redirect from www")
    }
}

val FieldsetPage = Page(
    "Fieldset",
    listOf(
        Example("Basic") { FieldsetExample() },
        Example("With an error") { FieldsetErrorExample() },
        Example("Disabled") { FieldsetDisabledExample() },
    ),
)
