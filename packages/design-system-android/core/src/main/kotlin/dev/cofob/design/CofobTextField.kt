package dev.cofob.design

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicSecureTextField
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldDecorator
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

@Composable
internal fun CofobTextField(props: TextFieldProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    val interactionSource = remember { MutableInteractionSource() }
    val textStyle = props.textStyle(
        cfTextStyle(controlFontSize(props.size)).copy(
            color = colors.text,
            textAlign = if (props.steps != null) TextAlign.Center else TextAlign.Unspecified,
            fontFeatureSettings = if (props.leftToRight) "tnum" else null,
        ),
    )
    val field = modifier.minimumInteractiveComponentSize().focusRingMargin()
    val cursor = SolidColor(colors.text)
    val lineHeight = CofobTheme.metrics.icon4_5
    // The label and the message are inside, so that touch and screen readers take them as parts of the field.
    val decorator = TextFieldDecorator { innerTextField ->
        FieldParts(props.label, props.size, props.required, props.hint, props.error, props.count, handle = props.handle) {
            FieldFrame(
                interactionSource,
                props.size,
                props.enabled,
                invalid = props.error != null,
                multiline = props.lineLimits is TextFieldLineLimits.MultiLine,
                startsWithButton = props.steps != null || props.leadingButton != null,
                endsWithButton = props.actions.isNotEmpty() && props.trailing == null,
                steps = props.steps,
            ) {
                CompositionLocalProvider(
                    LocalContentColor provides colors.text,
                    LocalTextStyle provides textStyle,
                ) {
                    props.leadingButton?.invoke()
                    props.leading?.let {
                        Box(props.handle) {
                            CompositionLocalProvider(
                                LocalContentColor provides if (props.unit != null) colors.textMuted else colors.text,
                            ) { IconSlot(content = it) }
                        }
                    }
                    val input: @Composable () -> Unit = {
                        if (props.placeholder != null && props.state.text.isEmpty()) {
                            Text(props.placeholder, color = colors.textSubtle, maxLines = 1)
                        }
                        innerTextField()
                    }
                    if (props.chips.isEmpty()) {
                        Box(Modifier.weight(1f), propagateMinConstraints = true) { input() }
                    } else {
                        FlowRow(
                            Modifier.weight(1f),
                            Arrangement.spacedBy(CofobTheme.metrics.space1),
                            Arrangement.spacedBy(CofobTheme.metrics.space1),
                            Alignment.CenterVertically,
                        ) {
                            CofobChips(props.chips, props.enabled)
                            Box(Modifier.weight(1f).widthIn(min = 64.dp)) { input() }
                        }
                    }
                    props.unit?.let { Text(it, color = colors.textMuted) }
                    props.actions.forEach { FieldButton(it, props.size, props.enabled) }
                    props.trailing?.let {
                        // A button goes over the space around the text, so that the field keeps its height.
                        val line = Modifier.layout { measurable, constraints ->
                            val part = measurable.measure(constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity))
                            val height = minOf(part.height, lineHeight.roundToPx())
                            layout(part.width, height) { part.place(0, (height - part.height) / 2) }
                        }
                        Box(line) { IconSlot(pictures = true, content = it) }
                    }
                }
            }
        }
    }
    if (props.obfuscation != null) {
        BasicSecureTextField(
            state = props.state,
            modifier = field,
            enabled = props.enabled,
            readOnly = props.readOnly,
            inputTransformation = props.inputTransformation,
            textStyle = textStyle,
            keyboardOptions = props.keyboardOptions,
            onKeyboardAction = props.onKeyboardAction,
            interactionSource = interactionSource,
            cursorBrush = cursor,
            decorator = decorator,
            textObfuscationMode = props.obfuscation,
        )
    } else {
        BasicTextField(
            state = props.state,
            modifier = field,
            enabled = props.enabled,
            readOnly = props.readOnly,
            inputTransformation = props.inputTransformation,
            textStyle = textStyle,
            keyboardOptions = props.keyboardOptions,
            onKeyboardAction = props.onKeyboardAction,
            lineLimits = props.lineLimits,
            interactionSource = interactionSource,
            cursorBrush = cursor,
            outputTransformation = props.outputTransformation,
            decorator = decorator,
        )
    }
}

/** Border and background of a field. */
@Composable
internal fun FieldFrame(
    interactionSource: InteractionSource,
    size: CfSize,
    enabled: Boolean,
    invalid: Boolean,
    multiline: Boolean = false,
    startsWithButton: Boolean = false,
    endsWithButton: Boolean = false,
    steps: FieldSteps? = null,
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
    val vertical = when (size) {
        CfSize.Sm -> if (multiline) metrics.space1 else metrics.controlPaddingBlockSm
        CfSize.Md -> if (multiline) metrics.space2 else metrics.controlPaddingBlockMd
        CfSize.Lg -> if (multiline) metrics.space3 else metrics.controlPaddingBlockLg
    }
    val horizontal = metrics.space3 + 1.dp
    val frame = Modifier
        .fillMaxWidth()
        .focusRing(interactionSource, metrics.radiusMd)
        .alpha(if (enabled) 1f else 0.7f)
        .background(if (enabled) colors.surfaceRaised else colors.surfaceMuted, shape)
        .border(1.dp, border, shape)
        .heightIn(min = controlHeight(size))
    val input = Modifier.padding(
        start = if (startsWithButton) metrics.space1 else horizontal,
        top = vertical + 1.dp,
        end = when {
            steps != null -> metrics.space2
            // A button is nearer to the border than text.
            endsWithButton -> horizontal - metrics.space1_5
            else -> horizontal
        },
        bottom = vertical + 1.dp,
    )
    val gap = Arrangement.spacedBy(if (startsWithButton) metrics.space1 else metrics.space2)
    val alignment = if (multiline) Alignment.Top else Alignment.CenterVertically
    if (steps == null) {
        Row(frame.then(input), gap, alignment, content)
    } else {
        Row(frame.height(IntrinsicSize.Min), verticalAlignment = Alignment.CenterVertically) {
            StepButton(steps.decrement, size, enabled && steps.canDecrement)
            VerticalLine()
            Row(Modifier.weight(1f).then(input), gap, alignment, content)
            VerticalLine()
            StepButton(steps.increment, size, enabled && steps.canIncrement)
        }
    }
}

@Composable
private fun VerticalLine() {
    Box(Modifier.padding(vertical = 1.dp).width(1.dp).fillMaxHeight().background(CofobTheme.colors.border))
}

@Composable
private fun StepButton(action: FieldAction, size: CfSize, enabled: Boolean) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val highlighted = enabled && (pressed || hovered)
    Box(
        Modifier
            .width(controlHeight(size))
            .fillMaxHeight()
            .padding(1.dp)
            .focusRing(interactionSource, metrics.radiusMd)
            .background(if (highlighted) colors.accentSoft else Color.Transparent, RoundedCornerShape(metrics.radiusMd))
            .clickable(interactionSource, null, enabled, role = Role.Button, onClick = action.onClick)
            .then(action.semantics),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            action.icon,
            contentDescription = null,
            Modifier.size(metrics.icon4).alpha(if (enabled) 1f else 0.55f),
            tint = if (highlighted) colors.accent else colors.textMuted,
        )
    }
}

@Composable
@ReadOnlyComposable
internal fun controlHeight(size: CfSize): Dp = when (size) {
    CfSize.Sm -> CofobTheme.metrics.controlHeightSm
    CfSize.Md -> CofobTheme.metrics.controlHeightMd
    CfSize.Lg -> CofobTheme.metrics.controlHeightLg
}

/** The button does not make the field higher. Its touch target is larger than its shape. */
@Composable
internal fun FieldButton(
    action: FieldAction,
    size: CfSize,
    enabled: Boolean,
    iconSize: Dp = CofobTheme.metrics.icon4_5,
    tint: Color = Color.Unspecified,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val highlighted = enabled && (pressed || hovered)
    val highlight = when {
        !highlighted -> Color.Transparent
        tint.isSpecified -> tint.copy(alpha = 0.1f)
        else -> colors.accentSoft
    }
    val box = minOf(metrics.controlHeightXs, controlHeight(size) - 2.dp)
    Box(
        Modifier
            .layout { measurable, _ ->
                val button = measurable.measure(Constraints.fixed(box.roundToPx(), box.roundToPx()))
                val height = minOf(button.height, metrics.icon4_5.roundToPx())
                layout(button.width, height) { button.place(0, (height - button.height) / 2) }
            }
            .focusRing(interactionSource, metrics.radiusSm)
            .background(highlight, RoundedCornerShape(metrics.radiusSm))
            .clickable(interactionSource, null, enabled, role = Role.Button, onClick = action.onClick)
            .then(action.semantics),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            action.icon,
            contentDescription = null,
            Modifier.size(minOf(iconSize, metrics.iconMaxSize ?: iconSize)),
            tint = when {
                tint.isSpecified -> tint
                highlighted -> colors.accent
                else -> colors.textMuted
            },
        )
    }
}

@Composable
internal fun FieldLabel(label: String, required: Boolean, modifier: Modifier = Modifier) {
    val spoken = AnnotatedString(spokenLabel(label, required))
    Text(
        text = if (required) "$label *" else label,
        modifier = modifier
            .then(if (LocalLabelsHidden.current) Modifier.layout { _, _ -> layout(0, 0) {} } else Modifier)
            .clearAndSetSemantics { text = spoken },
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
