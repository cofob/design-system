package dev.cofob.design

import android.text.format.DateFormat
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.TimeInput
import androidx.compose.material3.TimePicker
import androidx.compose.material3.TimePickerDialog
import androidx.compose.material3.TimePickerDialogDefaults
import androidx.compose.material3.TimePickerDisplayMode
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.coerceIn
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import kotlin.math.roundToInt

/**
 * Field for a time. It opens the time picker of Material, where the user can also type the time.
 *
 * @param min first time that the user can choose.
 * @param max last time that the user can choose.
 * @param step minutes between two times. Another time changes to the nearest one.
 * @param clearable shows a button that removes the time.
 * @param error replaces [hint].
 */
@Composable
public fun CfTimeField(
    value: LocalTime?,
    onValueChange: (LocalTime?) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    min: LocalTime? = null,
    max: LocalTime? = null,
    step: Int = 1,
    clearable: Boolean = false,
) {
    var open by rememberSaveable { mutableStateOf(false) }
    val format = timeFormat()
    PickerField(
        text = value?.let(format).orEmpty(),
        icon = CfIcons.Clock,
        openLabel = stringResource(R.string.cf_choose_time),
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
    if (open) TimeDialog(value, min ?: LocalTime.MIN, max ?: LocalTime.MAX, step, format, onValueChange) { open = false }
}

/** Follows the 12-hour or 24-hour setting of the system. */
@Composable
private fun timeFormat(): (LocalTime) -> String {
    val locale = LocalConfiguration.current.locales[0]
    val skeleton = if (DateFormat.is24HourFormat(LocalContext.current)) "Hm" else "hma"
    return remember(locale, skeleton) {
        DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(locale, skeleton), locale)::format
    }
}

@Composable
private fun TimeDialog(
    value: LocalTime?,
    min: LocalTime,
    max: LocalTime,
    step: Int,
    format: (LocalTime) -> String,
    onValueChange: (LocalTime) -> Unit,
    onDismiss: () -> Unit,
) {
    val initial = value ?: remember { LocalTime.now().coerceIn(min, max) }
    val state = rememberTimePickerState(
        initial.hour,
        initial.minute,
        is24Hour = DateFormat.is24HourFormat(LocalContext.current),
    )
    var mode by remember { mutableStateOf(TimePickerDisplayMode.Picker) }
    val minutes = ((state.hour * 60 + state.minute).toFloat() / step).roundToInt() * step
    val time = LocalTime.ofSecondOfDay(minutes.coerceAtMost(MINUTES_OF_DAY - step) * 60L)
    val allowed = time in min..max
    val cofob = CofobTheme.style == CfStyle.Cofob
    TimePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            PickerButton(android.R.string.ok, enabled = allowed) {
                onValueChange(time)
                onDismiss()
            }
        },
        title = { TimePickerDialogDefaults.Title(mode) },
        modeToggleButton = {
            TimePickerDialogDefaults.DisplayModeToggle(
                onDisplayModeChange = {
                    mode = if (mode == TimePickerDisplayMode.Picker) {
                        TimePickerDisplayMode.Input
                    } else {
                        TimePickerDisplayMode.Picker
                    }
                },
                displayMode = mode,
            )
        },
        dismissButton = { PickerButton(android.R.string.cancel, onClick = onDismiss) },
        shape = if (cofob) RoundedCornerShape(CofobTheme.metrics.radiusXl) else TimePickerDialogDefaults.shape,
        containerColor = if (cofob) CofobTheme.colors.surfaceRaised else TimePickerDialogDefaults.containerColor,
    ) {
        if (mode == TimePickerDisplayMode.Picker) TimePicker(state) else TimeInput(state)
        if (!allowed) ErrorText(stringResource(R.string.cf_time_range, format(min), format(max)))
    }
}

private const val MINUTES_OF_DAY = 24 * 60
