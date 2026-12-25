package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/** The parts that differ between the styles. */
internal interface CfRenderers {
    @Composable fun Theme(content: @Composable () -> Unit)

    @Composable fun Button(props: ButtonProps, modifier: Modifier)

    @Composable fun TextField(props: TextFieldProps, modifier: Modifier)

    @Composable fun Switch(props: SwitchProps, modifier: Modifier)
}
