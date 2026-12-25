package dev.cofob.design

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TriStateCheckbox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.state.ToggleableState

/** A switch is after its label, as in the settings of Android. A checkbox and a radio button are before it. */
@Composable
internal fun SystemChoice(props: ChoiceProps, modifier: Modifier) {
    val typography = MaterialTheme.typography
    val interactionSource = remember { MutableInteractionSource() }
    ChoiceColumn(modifier, props.error) { state ->
        Row(
            modifier = state
                .choice(props, interactionSource, LocalIndication.current)
                .heightIn(min = LocalMinimumInteractiveComponentSize.current)
                .wrapContentHeight(),
            horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            when (props.role) {
                Role.Checkbox -> {
                    val colors = if (props.invalid) {
                        CheckboxDefaults.colors(uncheckedColor = CofobTheme.colors.danger)
                    } else {
                        CheckboxDefaults.colors()
                    }
                    TriStateCheckbox(props.state, onClick = null, enabled = props.enabled, colors = colors)
                }

                Role.RadioButton ->
                    RadioButton(props.state == ToggleableState.On, onClick = null, enabled = props.enabled)

                else -> Unit
            }
            Column(Modifier.weight(1f, fill = false).alpha(if (props.enabled) 1f else 0.38f)) {
                val style = when (props.size) {
                    CfSize.Sm -> typography.bodyMedium
                    CfSize.Md -> typography.bodyLarge
                    CfSize.Lg -> typography.bodyLarge.copy(fontSize = CofobTheme.metrics.fontLg.small)
                }
                ProvideTextStyle(style) {
                    Row(verticalAlignment = Alignment.CenterVertically, content = props.label)
                }
                props.description?.let {
                    Text(it, color = CofobTheme.colors.textMuted, style = typography.bodyMedium)
                }
            }
            if (props.role == Role.Switch) {
                Switch(props.state == ToggleableState.On, onCheckedChange = null, enabled = props.enabled)
            }
        }
    }
}
