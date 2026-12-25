package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Reaction of one kind.
 *
 * @param label name for screen readers, such as "Thumbs up".
 * @param count number of people. It includes the user.
 * @param title for example the names of the people. A long press or the pointer shows it.
 * @param icon emoji or picture.
 */
@Immutable
public class CfReaction(
    public val id: String,
    public val label: String,
    public val count: Int,
    public val selected: Boolean = false,
    public val title: String? = null,
    public val icon: @Composable () -> Unit,
) {
    public constructor(
        id: String,
        label: String,
        emoji: String,
        count: Int,
        selected: Boolean = false,
        title: String? = null,
    ) : this(id, label, count, selected, title, { Text(emoji) })
}

/**
 * Emoji with the number of people who chose them.
 *
 * @param onToggle adds or removes the reaction of the user. Null for a list without buttons.
 * @param trailing for example a button that opens a [CfEmojiPicker].
 */
@Composable
public fun CfReactions(
    items: List<CfReaction>,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_reactions),
    onToggle: ((String) -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
) {
    FlowRow(
        modifier.semantics { contentDescription = label },
        Arrangement.spacedBy(CofobTheme.metrics.space1),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        for (item in items) {
            val chip: @Composable () -> Unit = { ReactionChip(item, onToggle?.let { { it(item.id) } }) }
            if (item.title == null) chip() else CfTooltip(item.title, content = chip)
        }
        trailing?.invoke()
    }
}

@Composable
private fun ReactionChip(item: CfReaction, onToggle: (() -> Unit)?) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val click = if (onToggle == null) {
        Modifier.semantics(mergeDescendants = true) {}
    } else {
        Modifier
            .toggleable(item.selected, interactionSource, null, role = Role.Checkbox) { onToggle() }
            .minimumInteractiveComponentSize()
            .focusRing(interactionSource, metrics.radiusFull)
    }
    val border = when {
        item.selected -> colors.accent
        interactionSource.isHighlighted() -> colors.borderStrong
        else -> colors.border
    }
    Row(
        click
            .background(if (item.selected) colors.accentSoft else colors.surfaceMuted, CircleShape)
            .border(1.dp, border, CircleShape)
            .defaultMinSize(minHeight = metrics.controlHeightXs)
            .padding(horizontal = metrics.space2),
        Arrangement.spacedBy(metrics.space1),
        Alignment.CenterVertically,
    ) {
        val iconStyle = cfTextStyle(metrics.fontMd.small, lineHeight = 1.25f)
        val size = with(LocalDensity.current) { iconStyle.fontSize.toDp() } * 1.25f
        Box(
            Modifier.defaultMinSize(size, size).clearAndSetSemantics { contentDescription = item.label },
            Alignment.Center,
        ) {
            ProvideTextStyle(iconStyle) { item.icon() }
        }
        Text(
            cfFormatNumber(item.count.toLong()),
            color = if (item.selected) colors.accent else colors.text,
            style = cfTextStyle(
                metrics.fontSm.small,
                if (item.selected) CfConstants.fontWeightSemibold else CfConstants.fontWeightNormal,
                lineHeight = 1f,
            ).copy(fontFeatureSettings = "tnum"),
        )
    }
}
