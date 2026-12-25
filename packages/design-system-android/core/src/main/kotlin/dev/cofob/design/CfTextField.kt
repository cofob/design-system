package dev.cofob.design

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.foundation.text.input.maxLengthTrim
import androidx.compose.foundation.text.input.then
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.LayoutDirection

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
        leading = leading,
        trailing = trailing,
        inputTransformation = inputTransformation,
        outputTransformation = outputTransformation,
        keyboardOptions = keyboardOptions,
        onKeyboardAction = onKeyboardAction,
    )
}

/** The field of [CfTextField] and of the other components with a text input. */
@Composable
internal fun FieldCore(
    state: TextFieldState,
    modifier: Modifier,
    label: String?,
    size: CfSize,
    enabled: Boolean,
    readOnly: Boolean = false,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String?,
    error: String?,
    maxLength: Int? = null,
    showCount: Boolean = false,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
    actions: List<FieldAction> = emptyList(),
    chips: List<FieldChip> = emptyList(),
    leadingButton: (@Composable () -> Unit)? = null,
    steps: FieldSteps? = null,
    unit: String? = null,
    handle: Modifier = Modifier,
    leftToRight: Boolean = false,
    lineLimits: TextFieldLineLimits = TextFieldLineLimits.SingleLine,
    obfuscation: TextObfuscationMode? = null,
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
            enabled = enabled && LocalGroupEnabled.current,
            readOnly = readOnly,
            required = required,
            placeholder = placeholder,
            hint = hint,
            error = error,
            count = if (showCount && maxLength != null) characterCount(state, maxLength) else null,
            leading = leading,
            trailing = trailing,
            actions = actions,
            chips = chips,
            leadingButton = leadingButton,
            steps = steps,
            unit = unit,
            handle = handle,
            leftToRight = leftToRight,
            lineLimits = lineLimits,
            obfuscation = obfuscation,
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

/** Small button at the end of a field. [on] is the state of a button that turns something on. */
internal class FieldAction(val icon: ImageVector, val label: String, val on: Boolean? = null, val onClick: () -> Unit) {
    val semantics: Modifier
        get() = Modifier.semantics {
            contentDescription = label
            on?.let { toggleableState = ToggleableState(it) }
        }
}

/** Buttons at both ends of a number field. */
internal class FieldSteps(
    val decrement: FieldAction,
    val increment: FieldAction,
    val canDecrement: Boolean,
    val canIncrement: Boolean,
)

/** Text of the character counter, and the same for screen readers. */
internal class CfCharacterCount(val text: String, val description: String)

@Composable
internal fun characterCount(state: TextFieldState, maxLength: Int): CfCharacterCount {
    val length = state.text.length
    val left = (maxLength - length).coerceAtLeast(0)
    return CfCharacterCount("$length/$maxLength", pluralStringResource(R.plurals.cf_characters_left, left, left))
}

/** The label as a screen reader says it. The visible label has an asterisk. */
@Composable
internal fun spokenLabel(label: String, required: Boolean): String =
    if (required) stringResource(R.string.cf_required, label) else label

/** A value in a field. A click on its button removes it. */
internal class FieldChip(val label: String, val removeLabel: String, val onRemove: () -> Unit)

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
    val actions: List<FieldAction>,
    val chips: List<FieldChip>,
    /** A button at the start of the field. It is as high as the field. */
    val leadingButton: (@Composable () -> Unit)?,
    val steps: FieldSteps?,
    val unit: String?,
    /** Modifier of the label and of the leading content. */
    val handle: Modifier,
    /** Numbers and codes keep their direction in a right-to-left layout. */
    val leftToRight: Boolean,
    val lineLimits: TextFieldLineLimits,
    /** How a password looks. Without it, the field shows its text. */
    val obfuscation: TextObfuscationMode?,
    val inputTransformation: InputTransformation?,
    val outputTransformation: OutputTransformation?,
    val keyboardOptions: KeyboardOptions,
    val onKeyboardAction: KeyboardActionHandler?,
) {
    @Composable
    @ReadOnlyComposable
    fun textStyle(base: TextStyle): TextStyle = when {
        !leftToRight -> base

        LocalLayoutDirection.current == LayoutDirection.Rtl && base.textAlign != TextAlign.Center ->
            base.copy(textDirection = TextDirection.Ltr, textAlign = TextAlign.Right)

        else -> base.copy(textDirection = TextDirection.Ltr)
    }
}
