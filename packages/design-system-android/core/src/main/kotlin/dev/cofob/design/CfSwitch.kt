package dev.cofob.design

import androidx.compose.foundation.Indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState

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
    labelHidden: Boolean = false,
) {
    CfSwitch(checked, onCheckedChange, modifier, size, enabled, description, error) { ChoiceLabel(label, labelHidden) }
}

@Composable
internal fun ChoiceLabel(label: String, hidden: Boolean) {
    if (hidden) Spacer(Modifier.semantics { contentDescription = label }) else Text(label)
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
    val props = ChoiceProps(
        role = Role.Switch,
        state = ToggleableState(checked),
        onClick = { onCheckedChange(!checked) },
        size = size,
        enabled = enabled && LocalGroupEnabled.current,
        description = description,
        error = error,
        label = label,
    )
    CofobTheme.style.renderers.Choice(props, modifier)
}

/** A switch, a checkbox, or a radio button. */
internal class ChoiceProps(
    val role: Role,
    val state: ToggleableState,
    val onClick: () -> Unit,
    val size: CfSize,
    val enabled: Boolean,
    val description: String?,
    val error: String?,
    val invalid: Boolean = error != null,
    /** Off for a choice that nobody can change, but that people read. */
    val dimmed: Boolean = !enabled,
    val label: @Composable RowScope.() -> Unit,
)

internal fun Modifier.choice(
    props: ChoiceProps,
    interactionSource: MutableInteractionSource,
    indication: Indication?,
): Modifier = with(props) {
    if (role == Role.RadioButton) {
        selectable(state == ToggleableState.On, interactionSource, indication, enabled, role, onClick)
    } else {
        triStateToggleable(state, interactionSource, indication, enabled, role, onClick)
    }
}
