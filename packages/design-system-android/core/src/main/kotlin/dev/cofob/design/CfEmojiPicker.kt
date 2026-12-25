package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Emoji or sticker of a [CfEmojiPicker].
 *
 * @param label name for screen readers and for the search.
 * @param keywords more words for the search.
 */
@Immutable
public class CfEmojiPickerItem(
    public val id: String,
    public val label: String,
    public val keywords: String = "",
    public val icon: @Composable () -> Unit,
) {
    public constructor(id: String, label: String, emoji: String, keywords: String = "") :
        this(id, label, keywords, { Text(emoji) })
}

/** Group of a [CfEmojiPicker]. [detail] is next to the title, for example a link to the source. */
@Immutable
public class CfEmojiPickerGroup(
    public val id: String,
    public val label: String,
    public val items: List<CfEmojiPickerItem>,
    public val detail: (@Composable () -> Unit)? = null,
)

/**
 * Emoji or stickers in groups with a search. It draws only the visible ones.
 *
 * @param size Lg for stickers.
 * @param emptyLabel text for a search without results.
 */
@Composable
public fun CfEmojiPicker(
    groups: List<CfEmojiPickerGroup>,
    onSelect: (CfEmojiPickerItem) -> Unit,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    searchLabel: String = stringResource(R.string.cf_search),
    emptyLabel: String = stringResource(R.string.cf_nothing_found),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val query = rememberTextFieldState()
    val words = query.text.trim().toString()
    val found = remember(groups, words) { filterEmoji(groups, words) }
    val cell = if (size == CfSize.Lg) 72.dp * metrics.densityScale else maxOf(metrics.controlHeightMd, LocalMinimumInteractiveComponentSize.current)
    Column(modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space2)) {
        CfSearchField(query, Modifier.semantics { contentDescription = searchLabel }, size = CfSize.Sm, placeholder = searchLabel)
        if (found.isEmpty()) {
            Text(
                emptyLabel,
                Modifier.fillMaxWidth().padding(metrics.space3).semantics { liveRegion = LiveRegionMode.Polite },
                colors.textMuted,
                textAlign = TextAlign.Center,
                style = cfTextStyle(metrics.fontSm.small),
            )
        }
        LazyVerticalGrid(GridCells.Adaptive(cell), Modifier.fillMaxWidth().heightIn(max = 256.dp)) {
            for (group in found) {
                item("group ${group.id}", { GridItemSpan(maxLineSpan) }) { GroupTitle(group) }
                items(group.items, { "${group.id} ${it.id}" }) { item -> EmojiButton(item, size, cell) { onSelect(item) } }
            }
        }
    }
}

@Composable
private fun GroupTitle(group: CfEmojiPickerGroup) {
    val metrics = CofobTheme.metrics
    val style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightMedium)
    Row(
        Modifier.fillMaxWidth().padding(metrics.space2, metrics.space1),
        Arrangement.SpaceBetween,
        Alignment.CenterVertically,
    ) {
        Text(group.label, Modifier.semantics { heading() }, CofobTheme.colors.textMuted, style = style)
        group.detail?.let { ProvideTextStyle(style) { it() } }
    }
}

@Composable
private fun EmojiButton(item: CfEmojiPickerItem, size: CfSize, height: Dp, onClick: () -> Unit) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val shape = RoundedCornerShape(metrics.radiusMd)
    Box(
        Modifier
            .fillMaxWidth()
            .height(height)
            .focusRing(interactionSource, metrics.radiusMd)
            .clip(shape)
            .background(if (interactionSource.isHighlighted()) CofobTheme.colors.surfaceMuted else Color.Transparent)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
            .semantics { contentDescription = item.label }
            .padding(if (size == CfSize.Lg) metrics.space1 else 0.dp),
        Alignment.Center,
    ) {
        val style = cfTextStyle(with(LocalDensity.current) { (22.dp * metrics.densityScale).toSp() }, lineHeight = 1.2f)
        Box(Modifier.clearAndSetSemantics {}) { ProvideTextStyle(style) { item.icon() } }
    }
}

/** The items with all [words] in the name or the keywords. */
internal fun filterEmoji(groups: List<CfEmojiPickerGroup>, words: String): List<CfEmojiPickerGroup> {
    val parts = words.lowercase().split(Regex("\\s+")).filter { it.isNotEmpty() }
    return groups.mapNotNull { group ->
        val items = group.items.filter { item ->
            val text = "${item.label} ${item.keywords}".lowercase()
            parts.all { it in text }
        }
        if (items.isEmpty()) null else CfEmojiPickerGroup(group.id, group.label, items, group.detail)
    }
}
