package dev.cofob.design

import androidx.compose.foundation.layout.RowScope
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * Turns a setting on or off. The label names the setting, not the state.
 *
 * @param error message below the switch.
 */
@Composable
public fun CfSwitch(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    error: String? = null,
) {
    CfSwitch(checked, onCheckedChange, modifier, size, enabled, description, error) { Text(label) }
}

/** A switch with other content in the label, for example a badge. */
@Composable
public fun CfSwitch(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    description: String? = null,
    error: String? = null,
    label: @Composable RowScope.() -> Unit,
) {
    CofobTheme.style.renderers.Switch(
        SwitchProps(
            checked = checked,
            onCheckedChange = onCheckedChange,
            size = size,
            enabled = enabled,
            description = description,
            error = error,
            label = label,
        ),
        modifier,
    )
}

internal class SwitchProps(
    val checked: Boolean,
    val onCheckedChange: (Boolean) -> Unit,
    val size: CfSize,
    val enabled: Boolean,
    val description: String?,
    val error: String?,
    val label: @Composable RowScope.() -> Unit,
)
