package dev.cofob.design

import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.state.ToggleableState

/** One option of several. Use it only for a layout that [CfRadioGroup] cannot show. */
@Composable
public fun CfRadio(
    selected: Boolean,
    onClick: () -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
) {
    CfRadio(selected, onClick, modifier, size, enabled, description) { Text(label) }
}

/** A radio button with other content in the label, for example a badge. */
@Composable
public fun CfRadio(
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    label: @Composable RowScope.() -> Unit,
) {
    val props = ChoiceProps(
        role = Role.RadioButton,
        state = ToggleableState(selected),
        onClick = onClick,
        size = size,
        enabled = enabled && LocalGroupEnabled.current,
        description = description,
        error = null,
        label = label,
    )
    CofobTheme.style.renderers.Choice(props, modifier)
}

/**
 * A few options with one label. One of them can be on.
 *
 * @param selected value of the option that is on, or null.
 */
@Composable
public fun <T : Any> CfRadioGroup(
    options: List<CfOption<T>>,
    selected: T?,
    onSelectedChange: (T) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    error: String? = null,
    orientation: CfOrientation = CfOrientation.Vertical,
) {
    GroupParts(label, description, error, enabled, modifier, sideLabel = true) {
        OptionLayout(orientation, modifier = Modifier.selectableGroup()) { itemModifier ->
            options.forEach { option ->
                CfRadio(
                    selected = option.value == selected,
                    onClick = { onSelectedChange(option.value) },
                    label = option.label,
                    modifier = itemModifier,
                    size = size,
                    enabled = option.enabled,
                    description = option.description,
                )
            }
        }
    }
}
