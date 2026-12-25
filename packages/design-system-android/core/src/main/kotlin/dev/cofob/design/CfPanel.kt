package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * An area of a workspace with a bar at the top and its own scrolling. For a group of content on a page, use [CfCard].
 *
 * @param leading an avatar or a back button before the title.
 * @param toolbar controls between the title and the [actions].
 * @param footer stays at the bottom. It has space around it, except around a [CfStatusBar].
 * @param padded turn it off for a table or a list that fills the panel.
 * @param scrollable turn it off for a content that scrolls itself.
 */
@Composable
public fun CfPanel(
    modifier: Modifier = Modifier,
    title: String? = null,
    description: String? = null,
    leading: (@Composable () -> Unit)? = null,
    actions: (@Composable RowScope.() -> Unit)? = null,
    toolbar: (@Composable RowScope.() -> Unit)? = null,
    footer: (@Composable () -> Unit)? = null,
    padded: Boolean = true,
    scrollable: Boolean = true,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    BarLayout(
        modifier.fillsSlot().background(colors.surface),
        top = {
            if (title != null || leading != null || actions != null || toolbar != null) {
                PanelBar(title, description, leading, actions, toolbar)
                HorizontalDivider(color = colors.border)
            }
        },
        bottom = {
            footer?.let {
                CompositionLocalProvider(LocalPanelFooter provides true) {
                    Slot(Modifier.fillMaxWidth(), metrics.space2, metrics.space2, divider = true, it)
                }
            }
        },
    ) {
        Column(
            Modifier
                .then(if (scrollable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
                .padding(if (padded) metrics.space3 else 0.dp),
            content = content,
        )
    }
}

@Composable
private fun PanelBar(
    title: String?,
    description: String?,
    leading: (@Composable () -> Unit)?,
    actions: (@Composable RowScope.() -> Unit)?,
    toolbar: (@Composable RowScope.() -> Unit)?,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Row(
        Modifier.fillMaxWidth().heightIn(min = metrics.controlHeightSm + metrics.space2 * 2).padding(metrics.space2),
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        leading?.invoke()
        if (title != null) {
            Column(if (toolbar == null) Modifier.weight(1f) else Modifier) {
                val size = if (description == null) metrics.fontSm.small else metrics.fontMd.small
                Text(
                    title,
                    Modifier.padding(horizontal = metrics.space1).semantics { heading() },
                    colors.textStrong,
                    overflow = TextOverflow.Ellipsis,
                    maxLines = 1,
                    style = cfTextStyle(size, CfConstants.fontWeightSemibold, lineHeight = 1.35f),
                )
                description?.let {
                    Text(
                        it,
                        Modifier.padding(horizontal = metrics.space1),
                        colors.textMuted,
                        overflow = TextOverflow.Ellipsis,
                        maxLines = 1,
                        style = cfTextStyle(metrics.fontXs.small, lineHeight = 1.35f),
                    )
                }
            }
        }
        if (toolbar != null) {
            Row(Modifier.weight(1f), Arrangement.spacedBy(metrics.space2), Alignment.CenterVertically, toolbar)
        } else if (title == null) {
            Spacer(Modifier.weight(1f))
        }
        if (actions != null) {
            Row(horizontalArrangement = Arrangement.spacedBy(metrics.space1), verticalAlignment = Alignment.CenterVertically, content = actions)
        }
    }
}
