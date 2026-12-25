package dev.cofob.design

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDefaults
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.SelectableDates
import androidx.compose.material3.Text
import androidx.compose.material3.getSelectedDate
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.coerceIn
import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/**
 * Field for a date. It opens the date picker of Material, where the user can also type the date.
 *
 * @param min first date that the user can choose.
 * @param max last date that the user can choose.
 * @param clearable shows a button that removes the date.
 * @param error replaces [hint].
 */
@Composable
public fun CfDateField(
    value: LocalDate?,
    onValueChange: (LocalDate?) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    min: LocalDate? = null,
    max: LocalDate? = null,
    clearable: Boolean = false,
) {
    var open by rememberSaveable { mutableStateOf(false) }
    val locale = LocalConfiguration.current.locales[0]
    val formatter = remember(locale) { DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale) }
    PickerField(
        text = value?.let(formatter::format).orEmpty(),
        icon = CfIcons.Calendar,
        openLabel = stringResource(R.string.cf_choose_date),
        onOpen = { open = it },
        onClear = if (clearable && value != null) ({ onValueChange(null) }) else null,
        modifier = modifier,
        label = label,
        size = size,
        enabled = enabled,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error,
    )
    if (open) DateDialog(value, min, max, onValueChange) { open = false }
}

@Composable
private fun DateDialog(
    value: LocalDate?,
    min: LocalDate?,
    max: LocalDate?,
    onValueChange: (LocalDate) -> Unit,
    onDismiss: () -> Unit,
) {
    val years = DatePickerDefaults.YearRange
    val month = value ?: LocalDate.now().coerceIn(min ?: LocalDate.MIN, max ?: LocalDate.MAX)
    val state = rememberDatePickerState(
        initialSelectedDate = value,
        initialDisplayedMonth = YearMonth.from(month),
        yearRange = (min?.year ?: years.first)..(max?.year ?: years.last),
        selectableDates = remember(min, max) {
            object : SelectableDates {
                override fun isSelectableDate(utcTimeMillis: Long): Boolean {
                    val date = Instant.ofEpochMilli(utcTimeMillis).atOffset(ZoneOffset.UTC).toLocalDate()
                    return (min == null || date >= min) && (max == null || date <= max)
                }
            }
        },
    )
    val cofob = CofobTheme.style == CfStyle.Cofob
    val colors = if (cofob) {
        DatePickerDefaults.colors(containerColor = CofobTheme.colors.surfaceRaised)
    } else {
        DatePickerDefaults.colors()
    }
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            val date = state.getSelectedDate()
            PickerButton(android.R.string.ok, enabled = date != null) {
                date?.let(onValueChange)
                onDismiss()
            }
        },
        dismissButton = { PickerButton(android.R.string.cancel, onClick = onDismiss) },
        shape = if (cofob) RoundedCornerShape(CofobTheme.metrics.radiusXl) else DatePickerDefaults.shape,
        colors = colors,
    ) {
        DatePicker(state, Modifier.verticalScroll(rememberScrollState()), colors = colors)
    }
}

@Composable
internal fun PickerButton(text: Int, enabled: Boolean = true, onClick: () -> Unit) {
    CfButton(onClick, variant = CfButtonVariant.Ghost, enabled = enabled) { Text(stringResource(text)) }
}

/** A field that opens a picker and does not take text. */
@Composable
internal fun PickerField(
    text: String,
    icon: ImageVector,
    openLabel: String,
    onOpen: (Boolean) -> Unit,
    onClear: (() -> Unit)?,
    modifier: Modifier,
    label: String?,
    size: CfSize,
    enabled: Boolean,
    required: Boolean,
    placeholder: String?,
    hint: String?,
    error: String?,
) {
    val active = enabled && LocalGroupEnabled.current
    val open by rememberUpdatedState(onOpen)
    val opens = if (active) {
        Modifier
            .pointerInput(Unit) {
                awaitEachGesture {
                    // The text field takes the events in the main pass.
                    awaitFirstDown(pass = PointerEventPass.Initial)
                    if (waitForUpOrCancellation(PointerEventPass.Initial) != null) open(true)
                }
            }
            .onPreviewKeyEvent {
                val opens = it.key == Key.Enter || it.key == Key.NumPadEnter || it.key == Key.Spacebar
                if (opens && it.type == KeyEventType.KeyUp) open(true)
                opens
            }
            .semantics {
                role = Role.DropdownList
                onClick(openLabel) {
                    open(true)
                    true
                }
            }
    } else {
        Modifier
    }
    FieldCore(
        state = remember(text) { TextFieldState(text) },
        modifier = modifier.then(opens),
        label = label,
        size = size,
        enabled = active,
        readOnly = true,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error,
        actions = if (onClear != null && active) {
            listOf(
                FieldAction(CfIcons.X, stringResource(R.string.cf_clear)) {
                    onClear()
                    // The tap in the field opened the picker, and the button is in the field.
                    open(false)
                },
            )
        } else {
            emptyList()
        },
        trailing = {
            Icon(icon, contentDescription = null, Modifier.size(CofobTheme.metrics.icon4_5), CofobTheme.colors.textMuted)
        },
    )
}
