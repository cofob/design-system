package dev.cofob.design

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp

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
    override fun Choice(props: ChoiceProps, modifier: Modifier) = CofobChoice(props, modifier)

    @Composable
    override fun Spinner(diameter: Dp, line: Dp, modifier: Modifier) = CofobSpinner(diameter, line, modifier)

    @Composable
    override fun IconButton(props: IconButtonProps, modifier: Modifier) = CofobIconButton(props, modifier)

    @Composable
    override fun ButtonGroup(props: ButtonGroupProps, modifier: Modifier) = CofobButtonGroup(props, modifier)

    @Composable
    override fun SegmentedControl(props: SegmentsProps, modifier: Modifier) = CofobSegmentedControl(props, modifier)

    @Composable
    override fun ToggleGroup(props: ToggleGroupProps, modifier: Modifier) = CofobToggleGroup(props, modifier)

    @Composable
    override fun MenuOption(props: MenuOptionProps, modifier: Modifier) = CofobMenuOption(props, modifier)

    @Composable
    override fun MenuItems(
        groups: List<CfMenuGroup>,
        size: CfSize,
        entry: (CfMenuItem) -> Modifier,
        onClick: (CfMenuItem) -> Unit,
    ) =
        CofobMenuItems(groups, size, entry, onClick)

    @Composable
    override fun Chips(chips: List<FieldChip>, enabled: Boolean) = CofobChips(chips, enabled)
}
