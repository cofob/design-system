package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfForm
import dev.cofob.design.CfPasswordInput
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun PasswordInputExample() {
    CfPasswordInput(rememberTextFieldState(), label = "Password")
}

@Composable
fun PasswordInputNewPasswordExample() {
    CfPasswordInput(
        rememberTextFieldState(),
        label = "New password",
        required = true,
        hint = "At least 12 characters.",
        contentType = ContentType.NewPassword,
    )
}

@Composable
fun PasswordInputErrorExample() {
    CfPasswordInput(rememberTextFieldState(), label = "Current password", error = "The password is not correct.")
}

@Composable
fun PasswordInputLabelExample() {
    CfPasswordInput(
        rememberTextFieldState("cf-example-key"),
        label = "API key",
        contentType = null,
        toggleLabel = "Show API key",
    )
}

@Composable
fun PasswordInputSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfPasswordInput(rememberTextFieldState(), label = "Small", size = CfSize.Sm)
        CfPasswordInput(rememberTextFieldState(), label = "Medium", size = CfSize.Md)
        CfPasswordInput(rememberTextFieldState(), label = "Large", size = CfSize.Lg)
    }
}

@Composable
fun PasswordInputStateExample() {
    val passphrase = rememberTextFieldState()
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfPasswordInput(passphrase, label = "Passphrase", contentType = ContentType.NewPassword)
        Text(if (passphrase.text.length < 12) "Too short" else "Long enough")
    }
}

@Composable
fun PasswordInputSignInExample() {
    CfForm {
        CfTextField(
            rememberTextFieldState(),
            Modifier.semantics { contentType = ContentType.Username + ContentType.EmailAddress },
            label = "Email",
            required = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
        )
        CfPasswordInput(rememberTextFieldState(), label = "Password", required = true, imeAction = ImeAction.Done)
        CfButton(onClick = {}) { Text("Sign in") }
    }
}

val PasswordInputPage = Page(
    "PasswordInput",
    listOf(
        Example("Basic") { PasswordInputExample() },
        Example("New password") { PasswordInputNewPasswordExample() },
        Example("With an error") { PasswordInputErrorExample() },
        Example("Button label") { PasswordInputLabelExample() },
        Example("Sizes") { PasswordInputSizesExample() },
        Example("State") { PasswordInputStateExample() },
        Example("Sign-in form") { PasswordInputSignInExample() },
    ),
    control = true,
)
