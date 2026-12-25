package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp

/** The parts that differ between the styles. */
internal interface CfRenderers {
    @Composable fun Theme(content: @Composable () -> Unit)

    @Composable fun Button(props: ButtonProps, modifier: Modifier)

    @Composable fun TextField(props: TextFieldProps, modifier: Modifier)

    @Composable fun Choice(props: ChoiceProps, modifier: Modifier)

    @Composable fun Spinner(diameter: Dp, line: Dp, modifier: Modifier)

    @Composable fun IconButton(props: IconButtonProps, modifier: Modifier)

    @Composable fun ButtonGroup(props: ButtonGroupProps, modifier: Modifier)

    @Composable fun SegmentedControl(props: SegmentsProps, modifier: Modifier)

    @Composable fun ToggleGroup(props: ToggleGroupProps, modifier: Modifier)

    @Composable fun MenuOption(props: MenuOptionProps, modifier: Modifier)

    @Composable fun MenuItems(groups: List<CfMenuGroup>, size: CfSize, entry: (CfMenuItem) -> Modifier, onClick: (CfMenuItem) -> Unit)

    @Composable fun Chips(chips: List<FieldChip>, enabled: Boolean)
}
