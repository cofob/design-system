package dev.cofob.design

import androidx.compose.material3.LocalRippleThemeConfiguration
import androidx.compose.material3.MaterialExpressiveTheme
import androidx.compose.material3.RippleDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier

internal object SystemRenderers : CfRenderers {
    // Material draws a focus ring instead of a light overlay.
    @Composable
    override fun Theme(content: @Composable () -> Unit) = MaterialExpressiveTheme(
        colorScheme = materialColors(),
        typography = materialTypography(),
    ) {
        CompositionLocalProvider(
            LocalRippleThemeConfiguration provides RippleDefaults.InsetFocusRingThemeConfiguration,
            content = content,
        )
    }

    @Composable
    override fun Button(props: ButtonProps, modifier: Modifier) = SystemButton(props, modifier)

    @Composable
    override fun TextField(props: TextFieldProps, modifier: Modifier) = SystemTextField(props, modifier)

    @Composable
    override fun Switch(props: SwitchProps, modifier: Modifier) = SystemSwitch(props, modifier)
}
