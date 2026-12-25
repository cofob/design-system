package dev.cofob.design

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentDataType
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDataType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType

/**
 * Field for a password or another secret. A button shows the text.
 *
 * @param contentType tells the password manager what to fill in. Use `NewPassword` for a new password, and null for
 * a secret that is not a password.
 * @param toggleLabel name of the button for screen readers.
 * @param error replaces [hint].
 */
@Composable
public fun CfPasswordInput(
    state: TextFieldState,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    contentType: ContentType? = ContentType.Password,
    toggleLabel: String = stringResource(R.string.cf_show_password),
    imeAction: ImeAction = ImeAction.Default,
    onKeyboardAction: KeyboardActionHandler? = null,
) {
    var visible by rememberSaveable { mutableStateOf(false) }
    val toggle = FieldAction(if (visible) CfIcons.EyeOff else CfIcons.Eye, toggleLabel, visible) { visible = !visible }
    FieldCore(
        state = state,
        modifier = modifier.semantics {
            // Without a type, Compose tells the password manager that this is a password.
            if (contentType == null) contentDataType = ContentDataType.None else this.contentType = contentType
        },
        label = label,
        size = size,
        enabled = enabled,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error,
        actions = listOf(toggle),
        obfuscation = if (visible) TextObfuscationMode.Visible else TextObfuscationMode.System,
        keyboardOptions = KeyboardOptions(
            autoCorrectEnabled = false,
            keyboardType = KeyboardType.Password,
            imeAction = imeAction,
        ),
        onKeyboardAction = onKeyboardAction,
    )
}
