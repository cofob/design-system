package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable

/**
 * An option of a list, a menu, or a group.
 *
 * @param description a second line. Segments and toggle buttons do not show it.
 * @param group title of the group in a menu. Options of one group come after each other.
 * @param icon an icon before the label. Lists of checkboxes and radio buttons do not show it.
 */
@Immutable
public class CfOption<T>(
    public val value: T,
    public val label: String,
    public val description: String? = null,
    public val enabled: Boolean = true,
    public val group: String? = null,
    public val icon: (@Composable () -> Unit)? = null,
)
