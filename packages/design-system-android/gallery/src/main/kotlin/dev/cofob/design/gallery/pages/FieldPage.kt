package dev.cofob.design.gallery.pages

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfField
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

/** A text input of Compose, to show a control that is not in this system. */
@Composable
private fun PlainInput(name: String, initial: String = "") {
    BasicTextField(
        rememberTextFieldState(initial),
        Modifier
            .fillMaxWidth()
            .semantics { contentDescription = name }
            .border(1.dp, CofobTheme.colors.borderStrong)
            .heightIn(min = 48.dp)
            .wrapContentHeight()
            .padding(horizontal = 8.dp),
        textStyle = LocalTextStyle.current.copy(color = CofobTheme.colors.text),
        cursorBrush = SolidColor(CofobTheme.colors.text),
        lineLimits = TextFieldLineLimits.SingleLine,
    )
}

@Composable
fun FieldExample() {
    CfField("Release date") { PlainInput("Release date") }
}

@Composable
fun FieldHintExample() {
    CfField("Start time", required = true, hint = "In your time zone.") { PlainInput("Start time") }
}

@Composable
fun FieldErrorExample() {
    CfField("Guests", error = "Enter a number from 1 to 8.") { PlainInput("Guests", "12") }
}

val FieldPage = Page(
    "Field",
    listOf(
        Example("Basic") { FieldExample() },
        Example("Hint and required") { FieldHintExample() },
        Example("With an error") { FieldErrorExample() },
    ),
)
