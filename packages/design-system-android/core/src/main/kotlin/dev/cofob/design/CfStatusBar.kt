package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds

/**
 * One line of small facts under a document or a list. It cuts off what does not fit.
 *
 * @param end facts at the end of the line.
 */
@Composable
public fun CfStatusBar(
    modifier: Modifier = Modifier,
    end: (@Composable RowScope.() -> Unit)? = null,
    content: @Composable RowScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val gap = Arrangement.spacedBy(metrics.space4)
    Column(modifier.fillsSlot().fillMaxWidth().background(colors.surface)) {
        HorizontalDivider(color = colors.border)
        CompositionLocalProvider(
            LocalContentColor provides colors.textMuted,
            LocalTextStyle provides cfTextStyle(metrics.fontXs.small).copy(fontFeatureSettings = "tnum"),
        ) {
            Row(
                Modifier.fillMaxWidth().heightIn(min = metrics.rowHeightSm).padding(horizontal = metrics.space3).clipToBounds(),
                gap,
                Alignment.CenterVertically,
            ) {
                Row(Modifier.weight(1f).clipToBounds(), gap, Alignment.CenterVertically, content)
                end?.let { Row(horizontalArrangement = gap, verticalAlignment = Alignment.CenterVertically, content = it) }
            }
        }
    }
}
