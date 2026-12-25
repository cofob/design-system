package dev.cofob.design

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

internal object CofobRenderers : CfRenderers {
    @Composable
    override fun Theme(content: @Composable () -> Unit) = MaterialTheme(
        colorScheme = materialColors(),
        shapes = cofobShapes(),
        typography = materialTypography(),
        content = content,
    )

    @Composable
    override fun Button(props: ButtonProps, modifier: Modifier) = CofobButton(props, modifier)

    @Composable
    override fun TextField(props: TextFieldProps, modifier: Modifier) = CofobTextField(props, modifier)

    @Composable
    override fun Switch(props: SwitchProps, modifier: Modifier) = CofobSwitch(props, modifier)
}
