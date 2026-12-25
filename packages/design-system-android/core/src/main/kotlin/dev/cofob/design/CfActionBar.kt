package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier

/**
 * Buttons that stay at the bottom while the page scrolls, for example to save a long form. Use it as the bottom bar of
 * a `Scaffold`.
 *
 * In the footer of a [CfPanel], it has no line and no insets.
 *
 * @param content a short state before the [actions].
 */
@Composable
public fun CfActionBar(
    actions: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    windowInsets: WindowInsets = WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal + WindowInsetsSides.Bottom),
    content: @Composable () -> Unit = {},
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    // The footer already has the line, the color, and the space.
    val inFooter = LocalPanelFooter.current
    Column(modifier.fillMaxWidth().then(if (inFooter) Modifier else Modifier.background(colors.canvas))) {
        if (!inFooter) HorizontalDivider(color = colors.border)
        val space = if (inFooter) {
            Modifier.padding(start = metrics.space1)
        } else {
            Modifier.windowInsetsPadding(windowInsets).padding(vertical = metrics.space3)
        }
        FlowRow(
            Modifier.fillMaxWidth().then(space),
            Arrangement.spacedBy(metrics.space4, Alignment.End),
            Arrangement.spacedBy(metrics.space2),
            Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f)) { content() }
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(metrics.space2),
                verticalArrangement = Arrangement.spacedBy(metrics.space2),
            ) { actions() }
        }
    }
}
