package dev.cofob.design

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.maxLengthTrim
import androidx.compose.foundation.text.input.then
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics

/**
 * Single-line text input. It fills the available width.
 *
 * Set the keyboard type in [keyboardOptions]. For autofill, set `contentType` in the semantics of [modifier].
 *
 * @param label name of the field. Without it, set `contentDescription` in the semantics of [modifier].
 * @param error replaces [hint].
 * @param maxLength the field takes no more characters than this.
 * @param showCount shows the number of characters next to [maxLength].
 * @param leading content before the text, inside the field.
 * @param trailing content after the text, inside the field.
 */
@Composable
public fun CfTextField(
    state: TextFieldState,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    maxLength: Int? = null,
    showCount: Boolean = false,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    inputTransformation: InputTransformation? = null,
    outputTransformation: OutputTransformation? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    onKeyboardAction: KeyboardActionHandler? = null,
) {
    val limit = maxLength?.let { InputTransformation.maxLengthTrim(it) }
    CofobTheme.style.renderers.TextField(
        TextFieldProps(
            state = state,
            label = label,
            size = size,
            enabled = enabled,
            readOnly = readOnly,
            required = required,
            placeholder = placeholder,
            hint = hint,
            error = error,
            count = if (showCount && maxLength != null) characterCount(state, maxLength) else null,
            leading = leading,
            trailing = trailing,
            inputTransformation = if (inputTransformation != null && limit != null) {
                inputTransformation.then(limit)
            } else {
                inputTransformation ?: limit
            },
            outputTransformation = outputTransformation,
            keyboardOptions = keyboardOptions,
            onKeyboardAction = onKeyboardAction,
        ),
        modifier
            .fillMaxWidth()
            .then(if (error != null) Modifier.semantics { error(error) } else Modifier),
    )
}

/** Text of the character counter, and the same for screen readers. */
internal class CfCharacterCount(val text: String, val description: String)

@Composable
private fun characterCount(state: TextFieldState, maxLength: Int): CfCharacterCount {
    val length = state.text.length
    val left = (maxLength - length).coerceAtLeast(0)
    return CfCharacterCount("$length/$maxLength", pluralStringResource(R.plurals.cf_characters_left, left, left))
}

/** The label as a screen reader says it. The visible label has an asterisk. */
@Composable
internal fun spokenLabel(label: String, required: Boolean): String =
    if (required) stringResource(R.string.cf_required, label) else label

internal class TextFieldProps(
    val state: TextFieldState,
    val label: String?,
    val size: CfSize,
    val enabled: Boolean,
    val readOnly: Boolean,
    val required: Boolean,
    val placeholder: String?,
    val hint: String?,
    val error: String?,
    val count: CfCharacterCount?,
    val leading: (@Composable () -> Unit)?,
    val trailing: (@Composable () -> Unit)?,
    val inputTransformation: InputTransformation?,
    val outputTransformation: OutputTransformation?,
    val keyboardOptions: KeyboardOptions,
    val onKeyboardAction: KeyboardActionHandler?,
)
