package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfSize
import dev.cofob.design.CfTextField
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun TextFieldExample() {
    CfTextField(rememberTextFieldState(), label = "Name")
}

@Composable
fun TextFieldHintExample() {
    CfTextField(
        state = rememberTextFieldState(),
        modifier = Modifier.semantics { contentType = ContentType.EmailAddress },
        label = "Email",
        hint = "We only use this for replies.",
        required = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
    )
}

@Composable
fun TextFieldErrorExample() {
    CfTextField(
        state = rememberTextFieldState("example"),
        label = "Website",
        error = "Enter a full URL.",
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
    )
}

@Composable
fun TextFieldSizesExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTextField(rememberTextFieldState(), label = "Small", size = CfSize.Sm)
        CfTextField(rememberTextFieldState(), label = "Medium", size = CfSize.Md)
        CfTextField(rememberTextFieldState(), label = "Large", size = CfSize.Lg)
    }
}

@Composable
fun TextFieldAffixesExample() {
    CfTextField(
        state = rememberTextFieldState(),
        label = "Price",
        leading = { Icon(Icons.Wallet, contentDescription = null) },
        trailing = { Text("EUR") },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
    )
}

@Composable
fun TextFieldControlledExample() {
    val slug = rememberTextFieldState("field-notes")

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfTextField(slug, label = "Address")
        Text("example.com/${slug.text}", color = CofobTheme.colors.textMuted)
    }
}

@Composable
fun TextFieldValidationExample() {
    val code = rememberTextFieldState()
    var error by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfTextField(code, label = "Code", error = error)
        CfButton(
            onClick = { error = if (code.text.isEmpty()) "Enter the code from the email." else null },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Confirm")
        }
    }
}

@Composable
fun TextFieldCounterExample() {
    CfTextField(
        state = rememberTextFieldState(),
        label = "Title",
        hint = "Shown in search results.",
        maxLength = 60,
        showCount = true,
    )
}

@Composable
fun TextFieldDisabledExample() {
    CfTextField(rememberTextFieldState("field-notes"), label = "Address", enabled = false)
}

val TextFieldPage = Page(
    "TextField",
    listOf(
        Example("Basic") { TextFieldExample() },
        Example("Hint and required") { TextFieldHintExample() },
        Example("With an error") { TextFieldErrorExample() },
        Example("Sizes") { TextFieldSizesExample() },
        Example("Icon and unit") { TextFieldAffixesExample() },
        Example("Controlled") { TextFieldControlledExample() },
        Example("Validation on submit") { TextFieldValidationExample() },
        Example("Character counter") { TextFieldCounterExample() },
        Example("Disabled") { TextFieldDisabledExample() },
    ),
    control = true,
)
