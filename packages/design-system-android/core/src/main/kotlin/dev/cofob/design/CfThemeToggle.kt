package dev.cofob.design

import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow

/**
 * Button that changes the color mode. Put [mode] in [CofobTheme] and store it in the app.
 *
 * @param cycle the modes in the order of the clicks.
 * @param label visible name of a mode.
 */
@Composable
public fun CfThemeToggle(
    mode: CfColorMode,
    onModeChange: (CfColorMode) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    cycle: List<CfColorMode> = listOf(CfColorMode.System, CfColorMode.Light, CfColorMode.Dark),
    label: @Composable (CfColorMode) -> String = { themeName(it) },
) {
    val next = cycle[(cycle.indexOf(mode) + 1) % cycle.size]
    val description = stringResource(R.string.cf_theme_switch, label(mode), label(next))
    CfButton(
        onClick = { onModeChange(next) },
        modifier = modifier.semantics { contentDescription = description },
        variant = CfButtonVariant.Secondary,
        enabled = enabled,
        leading = {
            val icon = when (mode) {
                CfColorMode.Light -> CfIcons.Sun
                CfColorMode.Dark -> CfIcons.Moon
                CfColorMode.System -> CfIcons.Monitor
            }
            TextSizedIcon { Icon(icon, contentDescription = null) }
        },
    ) {
        Text(label(mode), Modifier.clearAndSetSemantics {}, overflow = TextOverflow.Ellipsis, maxLines = 1)
    }
}

@Composable
private fun themeName(mode: CfColorMode): String = stringResource(
    when (mode) {
        CfColorMode.Light -> R.string.cf_theme_light
        CfColorMode.Dark -> R.string.cf_theme_dark
        CfColorMode.System -> R.string.cf_theme_system
    },
)
