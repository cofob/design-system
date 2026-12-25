package dev.cofob.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

@Composable
internal fun CofobTextField(props: TextFieldProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    val interactionSource = remember { MutableInteractionSource() }
    val textStyle = cfTextStyle(controlFontSize(props.size))
    BasicTextField(
        state = props.state,
        modifier = modifier.minimumInteractiveComponentSize().focusRingMargin(),
        enabled = props.enabled,
        readOnly = props.readOnly,
        inputTransformation = props.inputTransformation,
        textStyle = textStyle.copy(color = colors.text),
        keyboardOptions = props.keyboardOptions,
        onKeyboardAction = props.onKeyboardAction,
        lineLimits = TextFieldLineLimits.SingleLine,
        interactionSource = interactionSource,
        cursorBrush = SolidColor(colors.text),
        outputTransformation = props.outputTransformation,
        // The label and the message are inside, so that touch and screen readers take them as parts of the field.
        decorator = { innerTextField ->
            Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space1_5)) {
                props.label?.let { FieldLabel(it, props.required) }
                FieldFrame(interactionSource, props.size, props.enabled, invalid = props.error != null) {
                    CompositionLocalProvider(
                        LocalContentColor provides colors.text,
                        LocalTextStyle provides textStyle,
                    ) {
                        props.leading?.let { IconSlot(content = it) }
                        Box(Modifier.weight(1f)) {
                            if (props.placeholder != null && props.state.text.isEmpty()) {
                                Text(props.placeholder, color = colors.textSubtle, maxLines = 1)
                            }
                            innerTextField()
                        }
                        props.trailing?.let { IconSlot(content = it) }
                    }
                }
                FieldMessage(props.hint, props.error, props.count)
            }
        },
    )
}

/** Border and background of a field. */
@Composable
internal fun FieldFrame(
    interactionSource: InteractionSource,
    size: CfSize,
    enabled: Boolean,
    invalid: Boolean,
    content: @Composable RowScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusMd)
    val border by animateColorAsState(
        if (invalid) colors.danger else colors.borderStrong,
        tween(CfConstants.durationFast, easing = CfConstants.easeStandard),
        label = "border",
    )
    val (minHeight, vertical) = when (size) {
        CfSize.Sm -> metrics.controlHeightSm to metrics.controlPaddingBlockSm
        CfSize.Md -> metrics.controlHeightMd to metrics.controlPaddingBlockMd
        CfSize.Lg -> metrics.controlHeightLg to metrics.controlPaddingBlockLg
    }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .focusRing(interactionSource, metrics.radiusMd)
            .alpha(if (enabled) 1f else 0.7f)
            .background(if (enabled) colors.surfaceRaised else colors.surfaceMuted, shape)
            .border(1.dp, border, shape)
            .heightIn(min = minHeight)
            .padding(horizontal = metrics.space3 + 1.dp, vertical = vertical + 1.dp),
        horizontalArrangement = Arrangement.spacedBy(metrics.space2),
        verticalAlignment = Alignment.CenterVertically,
        content = content,
    )
}

@Composable
internal fun FieldLabel(label: String, required: Boolean) {
    val spoken = AnnotatedString(spokenLabel(label, required))
    Text(
        text = if (required) "$label *" else label,
        modifier = Modifier.clearAndSetSemantics { text = spoken },
        color = CofobTheme.colors.textStrong,
        style = cfTextStyle(CofobTheme.metrics.fontMd.small, CfConstants.fontWeightSemibold),
    )
}

/** The error or the hint, and the character counter. */
@Composable
internal fun FieldMessage(hint: String?, error: String?, count: CfCharacterCount?) {
    if (hint == null && error == null && count == null) return
    val colors = CofobTheme.colors
    val style = cfTextStyle(CofobTheme.metrics.fontSm.small)
    Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        Box(Modifier.weight(1f)) {
            if (error != null) ErrorText(error) else hint?.let { Text(it, color = colors.textMuted, style = style) }
        }
        count?.let {
            Text(
                it.text,
                Modifier.semantics { contentDescription = it.description },
                color = colors.textMuted,
                style = style.copy(fontFeatureSettings = "tnum"),
            )
        }
    }
}

@Composable
internal fun ErrorText(error: String) {
    Text(
        error,
        Modifier.semantics { liveRegion = LiveRegionMode.Polite },
        color = CofobTheme.colors.danger,
        style = cfTextStyle(CofobTheme.metrics.fontSm.small),
    )
}
