package dev.cofob.design

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardCapitalization

/**
 * Text input with several lines. It fills the available width.
 *
 * @param rows height of the field in lines.
 * @param maxRows with more than [rows], the field grows with the text up to this number of lines.
 * @param error replaces [hint].
 * @param maxLength the field takes no more characters than this.
 * @param showCount shows the number of characters next to [maxLength].
 */
@Composable
public fun CfTextarea(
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
    rows: Int = 4,
    maxRows: Int = rows,
    inputTransformation: InputTransformation? = null,
    keyboardOptions: KeyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
) {
    FieldCore(
        state = state,
        modifier = modifier,
        label = label,
        size = size,
        enabled = enabled,
        readOnly = readOnly,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error,
        maxLength = maxLength,
        showCount = showCount,
        lineLimits = TextFieldLineLimits.MultiLine(rows, maxRows),
        inputTransformation = inputTransformation,
        keyboardOptions = keyboardOptions,
    )
}
