package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import dev.cofob.design.tokens.CfConstants

/**
 * The bar at the top of a screen: the top app bar of Material. The links of the app are in [CfNavScaffold].
 *
 * @param navigation the button before the title, for example to go back.
 */
@Composable
public fun CfNavbar(
    title: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    navigation: @Composable () -> Unit = {},
    windowInsets: WindowInsets = TopAppBarDefaults.windowInsets,
    actions: @Composable RowScope.() -> Unit = {},
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val cofob = CofobTheme.style == CfStyle.Cofob
    Column(modifier) {
        TopAppBar(
            title = {
                if (cofob) {
                    ProvideTextStyle(cfTextStyle(metrics.fontLg.small, CfConstants.fontWeightSemibold), title)
                } else {
                    title()
                }
            },
            navigationIcon = navigation,
            actions = {
                Row(
                    Modifier.padding(end = metrics.space3),
                    Arrangement.spacedBy(metrics.space2),
                    Alignment.CenterVertically,
                    actions,
                )
            },
            windowInsets = windowInsets,
            colors = TopAppBarDefaults.topAppBarColors(colors.canvas, colors.canvas, titleContentColor = colors.textStrong),
        )
        if (cofob) HorizontalDivider(color = colors.border)
    }
}
