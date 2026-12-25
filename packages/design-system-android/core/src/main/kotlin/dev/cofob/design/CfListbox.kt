package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextOverflow
import dev.cofob.design.tokens.CfConstants

/**
 * A row of a [CfListbox].
 *
 * @param muted shows the label in a lighter color, for example for a step that is undone.
 * @param leading content before the label, for example an icon or a photo.
 * @param description second line. For a mark on the words of a search, use [cfHighlight].
 * @param meta short text at the end of the first line, for example a time. The label and the description then stay in one
 * line each.
 * @param metaIcon small icon before [meta], for example the state of a message.
 * @param trailing content at the end, for example a size or a badge.
 */
@Immutable
public class CfListboxItem<T>(
    public val value: T,
    public val label: String,
    public val description: AnnotatedString? = null,
    public val enabled: Boolean = true,
    public val muted: Boolean = false,
    public val meta: String? = null,
    public val metaIcon: (@Composable () -> Unit)? = null,
    public val leading: (@Composable () -> Unit)? = null,
    public val trailing: (@Composable () -> Unit)? = null,
) {
    public constructor(
        value: T,
        label: String,
        description: String?,
        enabled: Boolean = true,
        muted: Boolean = false,
        meta: String? = null,
        metaIcon: (@Composable () -> Unit)? = null,
        leading: (@Composable () -> Unit)? = null,
        trailing: (@Composable () -> Unit)? = null,
    ) : this(value, label, description?.let(::AnnotatedString), enabled, muted, meta, metaIcon, leading, trailing)
}

/**
 * Objects that stay visible, such as mail or devices. The selection has an effect at once.
 *
 * @param label name of the list for screen readers.
 * @param multiple several items can be selected.
 * @param onOpen gets the item after a double click or Enter.
 * @param menu actions of an item. The menu opens as a [CfContextMenu].
 */
@Composable
public fun <T> CfListbox(
    items: List<CfListboxItem<T>>,
    selected: Set<T>,
    onSelectedChange: (Set<T>) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    onOpen: ((T) -> Unit)? = null,
    menu: ((T) -> List<CfMenuEntry>)? = null,
    onMenuSelect: (T, CfMenuItem) -> Unit = { _, _ -> },
) {
    val list = modifier.fillMaxWidth().semantics {
        contentDescription = label
        collectionInfo = CollectionInfo(rowCount = items.size, columnCount = 1)
    }
    Column(if (multiple) list else list.selectableGroup()) {
        items.forEach { item ->
            val on = item.value in selected
            RowMenu(menu?.let { { it(item.value) } }, { onMenuSelect(item.value, it) }, item.label) { menuModifier ->
                ListboxRow(
                    item = item,
                    selected = on,
                    onClick = {
                        onSelectedChange(
                            when {
                                !multiple -> setOf(item.value)
                                on -> selected - item.value
                                else -> selected + item.value
                            },
                        )
                    },
                    onOpen = onOpen?.let { { it(item.value) } },
                    modifier = menuModifier,
                )
            }
        }
    }
}

@Composable
private fun <T> ListboxRow(
    item: CfListboxItem<T>,
    selected: Boolean,
    onClick: () -> Unit,
    onOpen: (() -> Unit)?,
    modifier: Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val enabled = item.enabled && LocalGroupEnabled.current
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val background = when {
        selected -> colors.accentSoft
        enabled && (hovered || pressed) -> colors.surfaceMuted
        else -> Color.Transparent
    }
    val content = when {
        selected -> colors.accent
        item.muted -> colors.textSubtle
        else -> colors.text
    }
    val quiet = if (selected || item.muted) content else colors.textMuted
    val number = cfTextStyle(metrics.fontSm.small).copy(fontFeatureSettings = "tnum")
    val openOnEnter = Modifier.onPreviewKeyEvent {
        val opens = onOpen != null && enabled && (it.key == Key.Enter || it.key == Key.NumPadEnter)
        if (opens && it.type == KeyEventType.KeyUp) onOpen()
        opens
    }
    Row(
        modifier
            .fillMaxWidth()
            .focusRing(interactionSource, metrics.radiusSm)
            .alpha(if (enabled) 1f else 0.55f)
            .background(background, RoundedCornerShape(metrics.radiusSm))
            .then(openOnEnter)
            .combinedClickable(
                interactionSource = interactionSource,
                indication = null,
                enabled = enabled,
                onDoubleClick = onOpen,
                onClick = onClick,
            )
            .semantics { this.selected = selected }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(horizontal = metrics.space3, vertical = metrics.controlPaddingBlockSm),
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides content) {
            item.leading?.let { PictureBox(metrics.icon4, it) }
            Column(Modifier.weight(1f)) {
                val strong = selected || item.meta != null
                val maxLines = if (item.meta != null) 1 else Int.MAX_VALUE
                Row(horizontalArrangement = Arrangement.spacedBy(metrics.space2)) {
                    Text(
                        item.label,
                        Modifier.weight(1f).alignByBaseline(),
                        fontWeight = if (strong) CfConstants.fontWeightSemibold else null,
                        overflow = TextOverflow.Ellipsis,
                        maxLines = maxLines,
                    )
                    item.metaIcon?.let {
                        Box(Modifier.align(Alignment.CenterVertically)) {
                            CompositionLocalProvider(LocalContentColor provides quiet) { IconBox(metrics.icon4, it) }
                        }
                    }
                    item.meta?.let {
                        val style = number.copy(fontSize = metrics.fontXs.small)
                        Text(it, Modifier.alignByBaseline(), color = quiet, style = style)
                    }
                }
                item.description?.let {
                    val style = cfTextStyle(metrics.fontSm.small)
                    Text(it, color = colors.textMuted, overflow = TextOverflow.Ellipsis, maxLines = maxLines, style = style)
                }
            }
            CompositionLocalProvider(LocalContentColor provides quiet, LocalTextStyle provides number) {
                item.trailing?.invoke()
            }
        }
    }
}
