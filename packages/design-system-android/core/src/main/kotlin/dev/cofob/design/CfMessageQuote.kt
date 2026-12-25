package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Short view of another message, in an answer or above a [CfMessageComposer].
 *
 * @param leading small picture.
 * @param onClick for example shows the message.
 * @param onRemove shows a button that removes the quote.
 */
@Composable
public fun CfMessageQuote(
    author: String,
    text: String,
    modifier: Modifier = Modifier,
    leading: (@Composable () -> Unit)? = null,
    onClick: (() -> Unit)? = null,
    onRemove: (() -> Unit)? = null,
    removeLabel: String = stringResource(R.string.cf_remove_quote),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusMd)
    val interactionSource = remember { MutableInteractionSource() }
    val click = if (onClick == null) {
        Modifier.semantics(mergeDescendants = true) {}
    } else {
        Modifier
            .focusRing(interactionSource, metrics.radiusMd)
            .clip(shape)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
            .background(if (interactionSource.isHighlighted()) colors.accent.copy(alpha = 0.1f) else Color.Transparent)
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
    }
    Row(
        modifier
            .clip(shape)
            .background(colors.accent.copy(alpha = 0.14f))
            .drawBehind {
                val line = 3.dp.toPx()
                val start = if (layoutDirection == LayoutDirection.Ltr) 0f else size.width - line
                drawRect(colors.accent, Offset(start, 0f), Size(line, size.height))
            },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(
            Modifier.weight(1f, fill = onRemove != null).then(click).padding(metrics.space3, metrics.space1_5),
            Arrangement.spacedBy(metrics.space2),
            Alignment.CenterVertically,
        ) {
            leading?.let {
                Box(Modifier.size(metrics.space8).clip(RoundedCornerShape(metrics.radiusSm)), propagateMinConstraints = true) { it() }
            }
            Column {
                val style = cfTextStyle(metrics.fontSm.small, lineHeight = metrics.lineHeightSnug)
                Text(
                    author,
                    color = colors.accent,
                    overflow = TextOverflow.Ellipsis,
                    maxLines = 1,
                    style = style.copy(fontWeight = CfConstants.fontWeightSemibold),
                )
                Text(text, color = colors.text, overflow = TextOverflow.Ellipsis, maxLines = 1, style = style)
            }
        }
        onRemove?.let { CloseButton(removeLabel, it) }
    }
}
