package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedSecureTextField
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldLabelScope
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.times

/** Material has no field with chips inside, so they are below it. */
@Composable
internal fun SystemTextField(props: TextFieldProps, modifier: Modifier) {
    if (props.chips.isEmpty()) {
        OutlinedField(props, modifier)
    } else {
        Column {
            OutlinedField(props, modifier)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
                SystemChips(props.chips, props.enabled)
            }
        }
    }
}

@Composable
private fun OutlinedField(props: TextFieldProps, modifier: Modifier) {
    // Medium and comfortable is the field of Material: 16 dp of padding and 56 dp of height.
    val padding = CofobTheme.metrics.densityScale * when (props.size) {
        CfSize.Sm -> 12.dp
        CfSize.Md -> 16.dp
        CfSize.Lg -> 20.dp
    }
    val textStyle = props.textStyle(
        when (props.size) {
            CfSize.Sm -> MaterialTheme.typography.bodyMedium
            CfSize.Md -> MaterialTheme.typography.bodyLarge
            CfSize.Lg -> MaterialTheme.typography.bodyLarge.copy(fontSize = CofobTheme.metrics.fontLg.small)
        },
    )
    // Without a minimum here, Material sets 56 dp.
    val field = modifier.heightIn(min = 48.dp)
    val label: (@Composable TextFieldLabelScope.() -> Unit)? = props.label?.let {
        {
            val spoken = AnnotatedString(spokenLabel(it, props.required))
            Text(if (props.required) "$it *" else it, props.handle.clearAndSetSemantics { text = spoken })
        }
    }
    val placeholder: (@Composable () -> Unit)? = props.placeholder?.let { { Text(it) } }
    val leading: (@Composable () -> Unit)? =
        props.leadingButton ?: props.leading?.let { { Box(props.handle) { it() } } }
    val suffix: (@Composable () -> Unit)? = props.unit?.let { { Text(it) } }
    val trailing: (@Composable () -> Unit)? = if (props.steps != null) {
        {
            Row {
                SystemStepButton(props.steps.decrement, props.enabled && props.steps.canDecrement)
                SystemStepButton(props.steps.increment, props.enabled && props.steps.canIncrement)
            }
        }
    } else if (props.actions.isEmpty()) {
        props.trailing
    } else {
        {
            Row(verticalAlignment = Alignment.CenterVertically) {
                props.actions.forEach {
                    IconButton(it.onClick, it.semantics, props.enabled) { Icon(it.icon, contentDescription = null) }
                }
                props.trailing?.let { Box(Modifier.padding(end = CofobTheme.metrics.space3)) { it() } }
            }
        }
    }
    val supportingText: (@Composable () -> Unit)? =
        if (props.hint == null && props.error == null && props.count == null) {
            null
        } else {
            { SupportingText(props.error ?: props.hint, props.error != null, props.count) }
        }
    val contentPadding = OutlinedTextFieldDefaults.contentPaddingWithoutLabel(top = padding, bottom = padding)
    if (props.obfuscation != null) {
        OutlinedSecureTextField(
            state = props.state,
            modifier = field,
            enabled = props.enabled,
            textStyle = textStyle,
            label = label,
            placeholder = placeholder,
            leadingIcon = leading,
            trailingIcon = trailing,
            supportingText = supportingText,
            isError = props.error != null,
            inputTransformation = props.inputTransformation,
            textObfuscationMode = props.obfuscation,
            keyboardOptions = props.keyboardOptions,
            onKeyboardAction = props.onKeyboardAction,
            contentPadding = contentPadding,
        )
    } else {
        OutlinedTextField(
            state = props.state,
            modifier = field,
            enabled = props.enabled,
            readOnly = props.readOnly,
            textStyle = textStyle,
            label = label,
            placeholder = placeholder,
            leadingIcon = leading,
            trailingIcon = trailing,
            suffix = suffix,
            supportingText = supportingText,
            isError = props.error != null,
            inputTransformation = props.inputTransformation,
            outputTransformation = props.outputTransformation,
            keyboardOptions = props.keyboardOptions,
            onKeyboardAction = props.onKeyboardAction,
            lineLimits = props.lineLimits,
            contentPadding = contentPadding,
        )
    }
}

@Composable
private fun SystemStepButton(action: FieldAction, enabled: Boolean) {
    IconButton(action.onClick, action.semantics, enabled) { Icon(action.icon, contentDescription = null) }
}

@Composable
private fun SupportingText(message: String?, isError: Boolean, count: CfCharacterCount?) {
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        Box(Modifier.weight(1f)) {
            message?.let {
                Text(it, if (isError) Modifier.semantics { liveRegion = LiveRegionMode.Polite } else Modifier)
            }
        }
        count?.let {
            Text(
                it.text,
                Modifier.semantics { contentDescription = it.description },
                style = LocalTextStyle.current.copy(fontFeatureSettings = "tnum"),
            )
        }
    }
}
