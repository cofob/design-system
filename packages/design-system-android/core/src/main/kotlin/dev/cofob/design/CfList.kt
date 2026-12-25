package dev.cofob.design

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

public enum class CfListVariant { Plain, Divided, Bordered }

/**
 * A row of [CfList].
 *
 * @param id identity of the row, for its state.
 * @param leading an icon or an avatar.
 * @param trailing a value, a badge, or a control.
 */
@Immutable
public class CfListItem(
    public val id: String,
    public val title: String,
    public val description: String? = null,
    public val leading: (@Composable () -> Unit)? = null,
    public val trailing: (@Composable () -> Unit)? = null,
    public val onClick: (() -> Unit)? = null,
)

/**
 * Rows with a title and details, for settings, sessions, or members. It draws only the visible rows. For rows that
 * people select, use [CfListbox].
 *
 * @param label name of the list for screen readers.
 */
@Composable
public fun CfList(
    items: List<CfListItem>,
    modifier: Modifier = Modifier,
    label: String? = null,
    variant: CfListVariant = CfListVariant.Divided,
    state: LazyListState = rememberLazyListState(),
) {
    val colors = CofobTheme.colors
    val shape = RoundedCornerShape(CofobTheme.metrics.radiusLg)
    val frame = if (variant == CfListVariant.Bordered) Modifier.clip(shape).border(1.dp, colors.border, shape) else Modifier
    BarLayout(modifier.then(frame), fill = false) {
        LazyColumn(Modifier.semantics { label?.let { contentDescription = it } }, state) {
            itemsIndexed(items, { _, item -> item.id }) { index, item ->
                if (CofobTheme.style == CfStyle.Cofob) CofobListRow(item, variant) else SystemListRow(item, variant)
                if (variant != CfListVariant.Plain && index < items.lastIndex) HorizontalDivider(color = colors.border)
            }
        }
    }
}

@Composable
private fun CofobListRow(item: CfListItem, variant: CfListVariant) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = item.onClick != null && interactionSource.isHighlighted()
    val click = item.onClick?.let { Modifier.clickable(interactionSource, null, role = Role.Button, onClick = it) } ?: Modifier
    val bordered = variant == CfListVariant.Bordered
    val inset = if (bordered) metrics.focusWidth + metrics.focusOffset else 0.dp
    Row(
        click
            .padding(inset)
            .focusRing(interactionSource, metrics.radiusSm)
            .fillMaxWidth()
            .heightIn(min = if (item.onClick == null) 0.dp else LocalMinimumInteractiveComponentSize.current)
            .padding(
                if (bordered) metrics.space4 - inset else 0.dp,
                (if (variant == CfListVariant.Plain) metrics.space2 else metrics.space3) - inset,
            ),
        Arrangement.spacedBy(metrics.space3),
        Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides colors.textMuted) {
            item.leading?.let { PictureBox(metrics.icon5, it) }
        }
        Column(Modifier.weight(1f).semantics(mergeDescendants = true) {}) {
            Text(
                item.title,
                color = when {
                    item.onClick == null -> colors.textStrong
                    highlighted -> colors.accentHover
                    else -> colors.accent
                },
                fontWeight = CfConstants.fontWeightMedium,
                textDecoration = if (highlighted) TextDecoration.Underline else null,
            )
            item.description?.let { Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small)) }
        }
        CompositionLocalProvider(LocalContentColor provides colors.textMuted) { item.trailing?.invoke() }
    }
}

@Composable
private fun SystemListRow(item: CfListItem, variant: CfListVariant) {
    val metrics = CofobTheme.metrics
    val leading: (@Composable () -> Unit)? = item.leading?.let { { PictureBox(metrics.icon6, it) } }
    val description: (@Composable () -> Unit)? = item.description?.let { { Text(it) } }
    val colors = when (variant) {
        CfListVariant.Bordered -> ListItemDefaults.colors()
        else -> ListItemDefaults.colors(containerColor = Color.Transparent)
    }
    if (item.onClick == null) {
        ListItem(
            Modifier.semantics(mergeDescendants = item.trailing == null) {},
            leadingContent = leading,
            trailingContent = item.trailing,
            supportingContent = description,
            colors = colors,
        ) { Text(item.title) }
    } else {
        ListItem(
            item.onClick,
            leadingContent = leading,
            trailingContent = item.trailing,
            supportingContent = description,
            colors = colors,
        ) { Text(item.title) }
    }
}
