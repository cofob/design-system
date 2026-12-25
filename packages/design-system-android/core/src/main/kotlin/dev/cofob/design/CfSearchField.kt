package dev.cofob.design

import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction

/**
 * Field for a search or a filter. It has a button that clears the text, and Escape does the same.
 *
 * @param onSearch gets the text after Enter or the search key of the keyboard.
 * @param clearLabel name of the button for screen readers.
 * @param error replaces [hint].
 */
@Composable
public fun CfSearchField(
    state: TextFieldState,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    clearLabel: String = stringResource(R.string.cf_clear_search),
    onSearch: ((String) -> Unit)? = null,
) {
    val filled = state.text.isNotEmpty()
    val escape = Modifier.onPreviewKeyEvent {
        val clears = filled && enabled && it.key == Key.Escape
        if (clears && it.type == KeyEventType.KeyDown) state.clearText()
        clears
    }
    FieldCore(
        state = state,
        modifier = modifier.then(escape),
        label = label,
        size = size,
        enabled = enabled,
        placeholder = placeholder,
        hint = hint,
        error = error,
        leading = { FieldIcon(CfIcons.Search) },
        actions = if (filled && enabled) listOf(FieldAction(CfIcons.X, clearLabel) { state.clearText() }) else emptyList(),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
        onKeyboardAction = {
            onSearch?.invoke(state.text.toString())
            it()
        },
    )
}

/** An icon of the component itself in a field. */
@Composable
internal fun FieldIcon(icon: ImageVector) {
    Icon(icon, contentDescription = null, Modifier.size(CofobTheme.metrics.icon4_5), CofobTheme.colors.textMuted)
}
