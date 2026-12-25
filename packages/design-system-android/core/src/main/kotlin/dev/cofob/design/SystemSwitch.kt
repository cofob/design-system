package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.Role

/** The switch is after the label, as in the settings of Android. */
@Composable
internal fun SystemSwitch(props: SwitchProps, modifier: Modifier) {
    val typography = MaterialTheme.typography
    SwitchColumn(modifier, props.error) { state ->
        Row(
            modifier = state
                .toggleable(
                    value = props.checked,
                    enabled = props.enabled,
                    role = Role.Switch,
                    onValueChange = props.onCheckedChange,
                )
                .heightIn(min = LocalMinimumInteractiveComponentSize.current)
                .wrapContentHeight(),
            horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4),
            verticalAlignment = Alignment.CenterVertically,
        ) {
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
            Switch(checked = props.checked, onCheckedChange = null, enabled = props.enabled)
        }
    }
}
