package dev.cofob.design

import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/** The previous or the next article. [label] replaces "Previous" or "Next". */
@Immutable
public class CfPageLink(public val title: String, public val label: String? = null, public val onClick: () -> Unit)

/** Links to the previous and the next article. For the pages of one list, use [CfPagination]. */
@Composable
public fun CfPageLinks(modifier: Modifier = Modifier, previous: CfPageLink? = null, next: CfPageLink? = null) {
    val gap = CofobTheme.metrics.space4
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val previousLabel = stringResource(R.string.cf_previous)
        val nextLabel = stringResource(R.string.cf_next)
        if (maxWidth < 192.dp * 2 + gap && previous != null && next != null) {
            Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(gap)) {
                PageLinkText(previous, previousLabel, Alignment.Start)
                PageLinkText(next, nextLabel, Alignment.End, Modifier.align(Alignment.End))
            }
        } else {
            Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(gap)) {
                Box(Modifier.weight(1f)) { previous?.let { PageLinkText(it, previousLabel, Alignment.Start) } }
                Box(Modifier.weight(1f), Alignment.TopEnd) { next?.let { PageLinkText(it, nextLabel, Alignment.End) } }
            }
        }
    }
}

@Composable
private fun PageLinkText(link: CfPageLink, label: String, alignment: Alignment.Horizontal, modifier: Modifier = Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val focused by interactionSource.collectIsFocusedAsState()
    val align = if (alignment == Alignment.End) TextAlign.End else TextAlign.Start
    Column(
        modifier
            .focusRing(interactionSource, metrics.radiusXs)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = link.onClick)
            .heightIn(min = LocalMinimumInteractiveComponentSize.current),
        horizontalAlignment = alignment,
    ) {
        Text(link.label ?: label, color = colors.textMuted, textAlign = align, style = cfTextStyle(metrics.fontSm.small))
        Text(
            link.title,
            color = colors.accent,
            fontWeight = CfConstants.fontWeightSemibold,
            textAlign = align,
            textDecoration = if (focused || interactionSource.isHighlighted()) TextDecoration.Underline else null,
        )
    }
}
