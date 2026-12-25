package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified

/**
 * One choice that is on or off.
 *
 * @param indeterminate some of the options below this one are on. A click reports true.
 * @param error message below the checkbox.
 */
@Composable
public fun CfCheckbox(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    indeterminate: Boolean = false,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    error: String? = null,
    labelHidden: Boolean = false,
) {
    CfCheckbox(checked, onCheckedChange, modifier, indeterminate, size, enabled, description, error) {
        ChoiceLabel(label, labelHidden)
    }
}

/** A checkbox with other content in the label, for example a link. */
@Composable
public fun CfCheckbox(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    indeterminate: Boolean = false,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    error: String? = null,
    label: @Composable RowScope.() -> Unit,
) {
    CheckboxCore(checked, onCheckedChange, modifier, indeterminate, size, enabled, description, error, error != null, label)
}

@Composable
private fun CheckboxCore(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier,
    indeterminate: Boolean,
    size: CfSize,
    enabled: Boolean,
    description: String?,
    error: String?,
    invalid: Boolean,
    label: @Composable RowScope.() -> Unit,
) {
    val props = ChoiceProps(
        role = Role.Checkbox,
        state = if (indeterminate) ToggleableState.Indeterminate else ToggleableState(checked),
        onClick = { onCheckedChange(indeterminate || !checked) },
        size = size,
        enabled = enabled && LocalGroupEnabled.current,
        description = description,
        error = error,
        invalid = invalid,
        label = label,
    )
    CofobTheme.style.renderers.Choice(props, modifier)
}

/**
 * A short list of options with one label. Any number of them can be on.
 *
 * @param minColumnWidth puts the options in columns of at least this width.
 */
@Composable
public fun <T> CfCheckboxGroup(
    options: List<CfOption<T>>,
    selected: Set<T>,
    onSelectedChange: (Set<T>) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    error: String? = null,
    orientation: CfOrientation = CfOrientation.Vertical,
    minColumnWidth: Dp = Dp.Unspecified,
) {
    GroupParts(label, description, error, enabled, modifier, sideLabel = true) {
        OptionLayout(orientation, minColumnWidth = minColumnWidth) { itemModifier ->
            options.forEach { option ->
                val checked = option.value in selected
                CheckboxCore(
                    checked = checked,
                    onCheckedChange = { onSelectedChange(if (it) selected + option.value else selected - option.value) },
                    modifier = itemModifier,
                    indeterminate = false,
                    size = size,
                    enabled = option.enabled,
                    description = option.description,
                    error = null,
                    invalid = error != null,
                    label = { Text(option.label) },
                )
            }
        }
    }
}

/** Options in a column, in a line, or in columns. */
@Composable
internal fun OptionLayout(
    orientation: CfOrientation,
    modifier: Modifier = Modifier,
    minColumnWidth: Dp = Dp.Unspecified,
    options: @Composable (Modifier) -> Unit,
) {
    val metrics = CofobTheme.metrics
    val gap = Arrangement.spacedBy(metrics.space5)
    when {
        minColumnWidth.isSpecified -> BoxWithConstraints(modifier) {
            val columns = ((maxWidth + metrics.space5) / (minColumnWidth + metrics.space5)).toInt().coerceAtLeast(1)
            val width = (maxWidth - metrics.space5 * (columns - 1)) / columns
            FlowRow(horizontalArrangement = gap, maxItemsInEachRow = columns) { options(Modifier.width(width - 0.1.dp)) }
        }

        orientation == CfOrientation.Horizontal ->
            FlowRow(modifier, horizontalArrangement = gap) { options(Modifier) }

        else -> Column(modifier) { options(Modifier) }
    }
}
