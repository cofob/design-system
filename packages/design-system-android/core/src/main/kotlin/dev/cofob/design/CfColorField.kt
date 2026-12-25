package dev.cofob.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.MenuDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.layout
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import java.util.Locale
import kotlin.math.roundToInt

/**
 * Field for a color without transparency. The user types it as `#0ea5e9` or sets it with the sliders of the picker.
 *
 * @param value the color, or null for an empty field.
 * @param onValueCommit gets the color at the end of a change, for example for an undo history.
 * @param pickerLabel name of the button of the picker for screen readers.
 * @param error replaces [hint].
 */
@Composable
public fun CfColorField(
    value: Color?,
    onValueChange: (Color?) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    hint: String? = null,
    error: String? = null,
    pickerLabel: String = stringResource(R.string.cf_color_picker),
    onValueCommit: (Color?) -> Unit = {},
) {
    val active = enabled && LocalGroupEnabled.current
    val state = remember { TextFieldState(value?.let(::formatHexColor).orEmpty()) }
    var committed by remember { mutableStateOf(value) }
    var open by remember { mutableStateOf(false) }
    LaunchedEffect(value) { state.setTextAndPlaceCursorAtEnd(value?.let(::formatHexColor).orEmpty()) }
    val commit = { color: Color? ->
        if (color != committed) {
            committed = color
            onValueCommit(color)
        }
    }
    // Text that is not a color returns to the last color.
    val finish = {
        val text = state.text.toString()
        val color = if (text.isBlank()) null else parseHexColor(text) ?: value
        state.setTextAndPlaceCursorAtEnd(color?.let(::formatHexColor).orEmpty())
        if (color != value) onValueChange(color)
        commit(color)
    }
    var focused by remember { mutableStateOf(false) }
    Box(modifier) {
        FieldCore(
            state = state,
            modifier = Modifier.onFocusChanged {
                if (focused && !it.hasFocus) finish()
                focused = it.hasFocus
            },
            label = label,
            size = size,
            enabled = active,
            required = required,
            hint = hint,
            error = error,
            leadingButton = { Swatch(value, size, active, pickerLabel) { open = true } },
            leftToRight = true,
            keyboardOptions = KeyboardOptions(
                autoCorrectEnabled = false,
                keyboardType = KeyboardType.Ascii,
                imeAction = ImeAction.Done,
            ),
            onKeyboardAction = {
                finish()
                it()
            },
        )
        ColorMenu(open, value, onValueChange, commit) {
            open = false
            commit(value)
        }
    }
}

/** Reads `#rgb` and `#rrggbb`, with or without `#`. Returns null for other text. */
internal fun parseHexColor(text: String): Color? {
    val digits = hexColor.matchEntire(text.trim())?.groupValues?.get(1) ?: return null
    val full = if (digits.length == 3) digits.map { "$it$it" }.joinToString("") else digits
    return Color(0xFF000000 or full.toLong(16))
}

private val hexColor = Regex("#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})")

internal fun formatHexColor(color: Color): String = "#%06x".format(Locale.ROOT, color.toArgb() and 0xFFFFFF)

@Composable
private fun Swatch(color: Color?, size: CfSize, enabled: Boolean, label: String, onClick: () -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val shape = RoundedCornerShape(metrics.radiusSm)
    val height = controlHeight(size) - 2.dp
    val field = metrics.icon4_5
    // The button does not make the field higher.
    val placement = Modifier.layout { measurable, _ ->
        val button = measurable.measure(Constraints.fixed(height.roundToPx(), height.roundToPx()))
        val reported = minOf(button.height, field.roundToPx())
        layout(button.width, reported) { button.place(0, (reported - button.height) / 2) }
    }
    Box(
        (if (CofobTheme.style == CfStyle.Cofob) placement else Modifier.size(48.dp).padding(metrics.space2))
            .semantics { contentDescription = label }
            .clickable(interactionSource, null, enabled, role = Role.Button, onClick = onClick)
            .padding(metrics.space1)
            .focusRing(interactionSource, metrics.radiusSm)
            .clip(shape)
            .background(color ?: Color.Transparent, shape)
            .border(1.dp, colors.borderStrong, shape)
            .drawBehind {
                if (color == null) {
                    drawLine(colors.danger, Offset(0f, this.size.height), Offset(this.size.width, 0f), 2.dp.toPx())
                }
            },
    )
}

@Composable
private fun ColorMenu(
    open: Boolean,
    value: Color?,
    onValueChange: (Color) -> Unit,
    onValueCommit: (Color) -> Unit,
    onDismiss: () -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val cofob = CofobTheme.style == CfStyle.Cofob
    DropdownMenu(
        expanded = open,
        onDismissRequest = onDismiss,
        shape = if (cofob) RoundedCornerShape(metrics.radiusLg) else MenuDefaults.shape,
        containerColor = if (cofob) colors.surfaceRaised else MenuDefaults.containerColor,
        shadowElevation = 8.dp,
        border = if (cofob) BorderStroke(1.dp, colors.border) else null,
    ) {
        // Gray and black have no hue, so the sliders keep it.
        var hsv by remember { mutableStateOf(hsv(value ?: Color.Black)) }
        val current = value ?: Color.Black
        if (formatHexColor(hsv.color) != formatHexColor(current)) hsv = hsv(current)
        val change = { next: Hsv ->
            hsv = next
            onValueChange(next.color)
        }
        Column(Modifier.width(280.dp).padding(horizontal = metrics.space4, vertical = metrics.space2)) {
            val commit = { onValueCommit(hsv.color) }
            ColorSlider(R.string.cf_hue, hsv.hue, 360f, "°", hues, commit) { change(hsv.copy(hue = it)) }
            ColorSlider(
                R.string.cf_saturation,
                hsv.saturation,
                100f,
                "%",
                listOf(hsv.copy(saturation = 0f).color, hsv.copy(saturation = 100f).color),
                commit,
            ) { change(hsv.copy(saturation = it)) }
            ColorSlider(
                R.string.cf_brightness,
                hsv.value,
                100f,
                "%",
                listOf(Color.Black, hsv.copy(value = 100f).color),
                commit,
            ) { change(hsv.copy(value = it)) }
        }
    }
}

@Composable
private fun ColorSlider(
    label: Int,
    value: Float,
    max: Float,
    unit: String,
    track: List<Color>,
    onValueCommit: () -> Unit,
    onValueChange: (Float) -> Unit,
) {
    SliderCore(
        value = value,
        onValueChange = onValueChange,
        label = stringResource(label),
        modifier = Modifier,
        valueRange = 0f..max,
        step = 1f,
        enabled = true,
        hint = null,
        showValue = true,
        formatValue = { "${it.roundToInt()}$unit" },
        layout = CfSliderLayout.Stacked,
        onValueCommit = { onValueCommit() },
        track = track,
    )
}

/** Hue in degrees, saturation and value in percent. */
private data class Hsv(val hue: Float, val saturation: Float, val value: Float) {
    val color: Color get() = Color.hsv(hue.coerceIn(0f, 360f), saturation / 100, value / 100)
}

private fun hsv(color: Color): Hsv {
    val parts = FloatArray(3)
    android.graphics.Color.colorToHSV(color.toArgb(), parts)
    return Hsv(parts[0], parts[1] * 100, parts[2] * 100)
}

private val hues = List(7) { Color.hsv(it * 60f, 1f, 1f) }
