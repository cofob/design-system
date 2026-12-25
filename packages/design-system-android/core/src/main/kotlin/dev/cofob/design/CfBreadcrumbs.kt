package dev.cofob.design

import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import dev.cofob.design.tokens.CfConstants

/** A page in [CfBreadcrumbs]. The current page has no [onClick]. */
@Immutable
public class CfBreadcrumb(public val label: String, public val onClick: (() -> Unit)? = null)

/** Path to the current page, for pages that are three or more levels deep. */
@Composable
public fun CfBreadcrumbs(items: List<CfBreadcrumb>, modifier: Modifier = Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    FlowRow(
        modifier.semantics { collectionInfo = CollectionInfo(1, items.size) },
        Arrangement.spacedBy(metrics.space2),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        val style = cfTextStyle(metrics.fontSm.small)
        items.forEachIndexed { index, item ->
            Row(horizontalArrangement = Arrangement.spacedBy(metrics.space2), verticalAlignment = Alignment.CenterVertically) {
                val place = Modifier.semantics { collectionItemInfo = CollectionItemInfo(0, 1, index, 1) }
                if (item.onClick == null) {
                    Text(
                        item.label,
                        place.semantics { selected = true },
                        colors.textStrong,
                        overflow = TextOverflow.Ellipsis,
                        maxLines = 1,
                        style = style.copy(fontWeight = CfConstants.fontWeightSemibold),
                    )
                } else {
                    BreadcrumbLink(item, item.onClick, place, style)
                }
                if (index < items.lastIndex) {
                    Text("/", Modifier.clearAndSetSemantics {}, colors.textSubtle, style = style)
                }
            }
        }
    }
}

@Composable
private fun BreadcrumbLink(item: CfBreadcrumb, onClick: () -> Unit, modifier: Modifier, style: TextStyle) {
    val colors = CofobTheme.colors
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    Text(
        item.label,
        modifier
            .minimumInteractiveComponentSize()
            .focusRing(interactionSource, CofobTheme.metrics.radiusXs)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick),
        if (highlighted) colors.accentHover else colors.textMuted,
        style = style.copy(textDecoration = TextDecoration.Underline),
    )
}
