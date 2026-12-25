package dev.cofob.design

import androidx.compose.material3.LocalRippleThemeConfiguration
import androidx.compose.material3.MaterialExpressiveTheme
import androidx.compose.material3.RippleDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp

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
    override fun Choice(props: ChoiceProps, modifier: Modifier) = SystemChoice(props, modifier)

    @Composable
    override fun Spinner(diameter: Dp, line: Dp, modifier: Modifier) = SystemSpinner(diameter, line, modifier)

    @Composable
    override fun IconButton(props: IconButtonProps, modifier: Modifier) = SystemIconButton(props, modifier)

    @Composable
    override fun ButtonGroup(props: ButtonGroupProps, modifier: Modifier) = SystemButtonGroup(props, modifier)

    @Composable
    override fun SegmentedControl(props: SegmentsProps, modifier: Modifier) = SystemSegmentedControl(props, modifier)

    @Composable
    override fun ToggleGroup(props: ToggleGroupProps, modifier: Modifier) = SystemToggleGroup(props, modifier)

    @Composable
    override fun MenuOption(props: MenuOptionProps, modifier: Modifier) = SystemMenuOption(props, modifier)

    @Composable
    override fun MenuItems(
        groups: List<CfMenuGroup>,
        size: CfSize,
        entry: (CfMenuItem) -> Modifier,
        onClick: (CfMenuItem) -> Unit,
    ) =
        SystemMenuItems(groups, size, entry, onClick)

    @Composable
    override fun Chips(chips: List<FieldChip>, enabled: Boolean) = SystemChips(chips, enabled)
}
