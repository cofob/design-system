package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.material3.Icon
import androidx.compose.material3.InputChip
import androidx.compose.material3.InputChipDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Field for several values that the user types. Enter or a comma adds a value, and Backspace removes the last one.
 *
 * @param max largest number of values.
 * @param validate returns a message for a wrong value, or null.
 * @param removeLabel name of the button of a value for screen readers.
 * @param error replaces [hint].
 */
@Composable
public fun CfTagsInput(
    values: List<String>,
    onValuesChange: (List<String>) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    inputState: TextFieldState = rememberTextFieldState(),
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    max: Int = Int.MAX_VALUE,
    validate: (String) -> String? = { null },
    removeLabel: (String) -> String = removeLabel(),
    duplicateLabel: (String) -> String = messageLabel(R.string.cf_tag_duplicate),
    maxLabel: String = stringResource(R.string.cf_tags_max, max),
    keyboardType: KeyboardType = KeyboardType.Text,
) {
    var problem by remember { mutableStateOf<String?>(null) }
    val add = { text: String ->
        val next = values.toMutableList()
        problem = null
        val rest = text.split(',').map { it.trim() }.filter { it.isNotEmpty() }.filterNot { tag ->
            val message = when {
                next.any { it.equals(tag, ignoreCase = true) } -> duplicateLabel(tag)
                next.size >= max -> maxLabel
                else -> validate(tag)
            }
            if (message == null) next += tag else problem = message
            message == null
        }
        if (next.size != values.size) onValuesChange(next)
        // A wrong value stays in the field.
        inputState.setTextAndPlaceCursorAtEnd(rest.joinToString(" "))
    }
    val currentAdd by rememberUpdatedState(add)
    LaunchedEffect(inputState) {
        snapshotFlow { inputState.text.toString() }.collect {
            if (',' in it) currentAdd(it)
        }
    }
    val removeLast = Modifier.onPreviewKeyEvent {
        val removes = it.key == Key.Backspace &&
            it.type == KeyEventType.KeyDown &&
            inputState.text.isEmpty() &&
            values.isNotEmpty()
        if (removes) onValuesChange(values.dropLast(1))
        removes
    }
    FieldCore(
        state = inputState,
        modifier = modifier.then(removeLast),
        label = label,
        size = size,
        enabled = enabled,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error ?: problem,
        chips = values.map { value ->
            FieldChip(value, removeLabel(value)) {
                problem = null
                onValuesChange(values - value)
            }
        },
        keyboardOptions = KeyboardOptions(keyboardType = keyboardType, imeAction = ImeAction.Done),
        onKeyboardAction = { if (inputState.text.isBlank()) it() else add(inputState.text.toString()) },
    )
}

@Composable
internal fun messageLabel(id: Int): (String) -> String {
    val resources = LocalResources.current
    return { resources.getString(id, it) }
}

@Composable
internal fun CofobChips(chips: List<FieldChip>, enabled: Boolean) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    chips.forEach { chip ->
        Row(
            Modifier
                .background(if (enabled) colors.surfaceMuted else colors.surfaceRaised, CircleShape)
                .border(1.dp, colors.border, CircleShape)
                .padding(start = metrics.space2, end = metrics.space0_5),
            Arrangement.spacedBy(metrics.space0_5),
            Alignment.CenterVertically,
        ) {
            Text(
                chip.label,
                color = colors.textMuted,
                style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightSemibold, lineHeight = 1.25f),
            )
            val remove = FieldAction(CfIcons.X, chip.removeLabel, onClick = chip.onRemove)
            FieldButton(remove, CfSize.Sm, enabled, metrics.icon3_5)
        }
    }
}

@Composable
internal fun SystemChips(chips: List<FieldChip>, enabled: Boolean) {
    chips.forEach { chip ->
        InputChip(
            selected = false,
            onClick = chip.onRemove,
            label = { Text(chip.label) },
            modifier = Modifier.semantics { onClick(chip.removeLabel, null) },
            enabled = enabled,
            trailingIcon = { Icon(CfIcons.X, contentDescription = null, Modifier.size(InputChipDefaults.IconSize)) },
        )
    }
}
