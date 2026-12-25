package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource

/**
 * Actions of a button. Put the menu into a `Box` with the button:
 *
 * ```
 * Box {
 *     CfButton(onClick = { open = true }) { Text("File") }
 *     CfDropdownMenu(open, { open = false }, actions, { run(it.id) })
 * }
 * ```
 *
 * To choose a value of a form, use [CfSelect].
 */
@Composable
public fun CfDropdownMenu(
    open: Boolean,
    onDismissRequest: () -> Unit,
    items: List<CfMenuEntry>,
    onSelect: (CfMenuItem) -> Unit,
    modifier: Modifier = Modifier,
    placement: CfPlacement = CfPlacement.Bottom,
    size: CfSize = CfSize.Md,
) {
    val label = stringResource(R.string.cf_menu)
    MenuPopup(open, onDismissRequest, rememberFloatingPosition(placement), items, onSelect, label, size, modifier)
}
