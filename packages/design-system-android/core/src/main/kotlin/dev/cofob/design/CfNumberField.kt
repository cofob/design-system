package dev.cofob.design

import androidx.compose.foundation.content.consume
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.text.DecimalFormatSymbols

/**
 * Field for an exact amount, with buttons that change it by one step.
 *
 * @param value the number, or null for an empty field.
 * @param onValueChange gets numbers inside the limits during typing, and the final number at the end.
 * @param onValueCommit gets the number at the end of a change, for example for an undo history.
 * @param step size of one step. Null accepts any number, and the buttons add 1.
 * @param maxFractionDigits rounds a number that the user types.
 * @param unit text after the number, such as `kg`.
 * @param calculate takes calculations such as `960/7`. The result comes at the end of the input.
 * @param scrub the user can drag the label or [leading] to change the number.
 * @param mixed the field stands for several different values. It shows [mixedLabel] until the user sets one.
 * @param error replaces [hint].
 */
@Composable
public fun CfNumberField(
    value: Double?,
    onValueChange: (Double?) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    hint: String? = null,
    error: String? = null,
    min: Double? = null,
    max: Double? = null,
    step: Double? = 1.0,
    maxFractionDigits: Int? = null,
    unit: String? = null,
    leading: (@Composable () -> Unit)? = null,
    showStepButtons: Boolean = true,
    calculate: Boolean = false,
    scrub: Boolean = false,
    mixed: Boolean = false,
    mixedLabel: String = stringResource(R.string.cf_mixed),
    decrementLabel: String = stringResource(R.string.cf_decrease),
    incrementLabel: String = stringResource(R.string.cf_increase),
    onValueCommit: (Double?) -> Unit = {},
) {
    val active = enabled && LocalGroupEnabled.current
    val rules = NumberRules(min, max, step ?: 1.0, aligned = step != null && !calculate, maxFractionDigits)
    val locale = LocalConfiguration.current.locales[0]
    val separator = remember(locale) { DecimalFormatSymbols.getInstance(locale).decimalSeparator }
    val editor = remember(separator) { NumberEditor(value.takeUnless { mixed }, separator) }
    editor.update(value, mixed, rules, calculate, onValueChange, onValueCommit)
    LaunchedEffect(editor, value, mixed) { editor.show(value.takeUnless { mixed }) }
    LaunchedEffect(editor) { snapshotFlow { editor.state.text.toString() }.collect { editor.typed(it) } }

    val canDecrement = value == null || rules.move(value, -1) < value
    val canIncrement = value == null || rules.move(value, 1) > value
    FieldCore(
        state = editor.state,
        modifier = modifier
            .onFocusChanged { if (!it.hasFocus) editor.finish() }
            .onPreviewKeyEvent { event ->
                val steps = when (event.key) {
                    Key.DirectionUp -> 1
                    Key.DirectionDown -> -1
                    else -> 0
                }
                if (steps != 0 && active && event.type == KeyEventType.KeyDown) {
                    editor.move(if (event.isShiftPressed) steps * 10 else steps)
                }
                steps != 0
            },
        label = label,
        size = size,
        enabled = active,
        required = required,
        placeholder = if (mixed) mixedLabel else null,
        hint = hint,
        error = error,
        leading = leading,
        steps = if (showStepButtons) {
            FieldSteps(
                FieldAction(CfIcons.Minus, decrementLabel) { editor.move(-1) },
                FieldAction(CfIcons.Plus, incrementLabel) { editor.move(1) },
                canDecrement,
                canIncrement,
            )
        } else {
            null
        },
        unit = unit,
        handle = if (scrub && active) Modifier.scrub(editor) else Modifier,
        leftToRight = true,
        inputTransformation = {
            val allowed = if (calculate) CALCULATION else NUMBER
            if (!asCharSequence().all { it.isDigit() || it in allowed }) revertAllChanges()
        },
        keyboardOptions = KeyboardOptions(
            autoCorrectEnabled = false,
            keyboardType = if (calculate) KeyboardType.Ascii else KeyboardType.Decimal,
            imeAction = ImeAction.Done,
        ),
        onKeyboardAction = {
            editor.finish()
            it()
        },
    )
}

private const val NUMBER = ".,٫-−"
private const val CALCULATION = "$NUMBER+*/() "

/** The text of the field and the changes of its number. */
private class NumberEditor(initial: Double?, private val separator: Char) {
    val state = TextFieldState(format(initial))
    private var value: Double? = null
    private var mixed = false
    private var calculate = false
    private lateinit var rules: NumberRules
    private var onValueChange: (Double?) -> Unit = {}
    private var onValueCommit: (Double?) -> Unit = {}

    /** The last number that the app knows. */
    private var reported = initial
    private var committed = initial

    fun update(
        value: Double?,
        mixed: Boolean,
        rules: NumberRules,
        calculate: Boolean,
        onValueChange: (Double?) -> Unit,
        onValueCommit: (Double?) -> Unit,
    ) {
        this.value = value
        this.mixed = mixed
        this.rules = rules
        this.calculate = calculate
        this.onValueChange = onValueChange
        this.onValueCommit = onValueCommit
    }

    private fun format(value: Double?) = value?.let { formatNumber(it, separator) }.orEmpty()

    private fun write(value: Double?) {
        val text = format(value)
        if (state.text.toString() != text) state.setTextAndPlaceCursorAtEnd(text)
    }

    /** Shows a number of the app. */
    fun show(value: Double?) {
        if (value == reported) return
        reported = value
        committed = value
        write(value)
    }

    private fun report(next: Double?) {
        if (next == reported) return
        reported = next
        onValueChange(next)
    }

    fun typed(text: String) {
        if (calculate) return
        val number = calculateNumber(text)
        if (text.isBlank() || number != null && rules.settle(number) == number) report(number)
    }

    /** Ends the input. Text that is not a number returns to the last number. */
    fun finish() {
        val text = state.text.toString()
        if (text != format(reported)) {
            val number = calculateNumber(text)
            when {
                text.isBlank() -> report(null)
                number != null -> report(rules.settle(number))
            }
            write(reported)
        }
        commit()
    }

    fun move(steps: Int) {
        finish()
        slide(steps)
        commit()
    }

    fun slide(steps: Int) {
        val next = rules.move(reported ?: value.takeIf { mixed }, steps)
        report(next)
        write(next)
    }

    fun commit() {
        if (reported == committed) return
        committed = reported
        onValueCommit(reported)
    }
}

/** A drag along the line changes the number by one step for each 4 dp. */
@Composable
private fun Modifier.scrub(editor: NumberEditor): Modifier {
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    return pointerInput(editor, rtl) {
        val distance = 4.dp.toPx()
        var rest = 0f
        detectHorizontalDragGestures(
            onDragStart = {
                rest = 0f
                editor.finish()
            },
            onDragEnd = editor::commit,
            onDragCancel = editor::commit,
        ) { change, amount ->
            change.consume()
            rest += if (rtl) -amount else amount
            val steps = (rest / distance).toInt()
            if (steps != 0) {
                rest -= steps * distance
                editor.slide(steps)
            }
        }
    }
}
