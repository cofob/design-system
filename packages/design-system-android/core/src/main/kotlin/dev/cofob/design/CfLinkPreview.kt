package dev.cofob.design

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Title, text, and picture of a linked page.
 *
 * @param site name of the website.
 */
@Composable
public fun CfLinkPreview(
    title: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    description: String? = null,
    site: String? = null,
    image: Painter? = null,
    imageDescription: String? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    val shape = RoundedCornerShape(metrics.radiusLg)
    Column(
        modifier
            .widthIn(max = 448.dp)
            .fillMaxWidth()
            .focusRing(interactionSource, metrics.radiusLg)
            .clip(shape)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
            .background(colors.surface)
            .border(1.dp, if (highlighted) colors.borderStrong else colors.border, shape),
    ) {
        image?.let {
            Image(
                it,
                imageDescription,
                Modifier.fillMaxWidth().aspectRatio(2f).background(colors.surfaceMuted),
                contentScale = ContentScale.Crop,
            )
        }
        Column(Modifier.padding(metrics.space3, metrics.space2), Arrangement.spacedBy(metrics.space0_5)) {
            val style = cfTextStyle(metrics.fontSm.small, lineHeight = metrics.lineHeightSnug)
            Text(
                title,
                color = colors.textStrong,
                textDecoration = if (highlighted) TextDecoration.Underline else null,
                style = style.copy(fontWeight = CfConstants.fontWeightSemibold),
            )
            description?.let {
                Text(it, color = colors.text, overflow = TextOverflow.Ellipsis, maxLines = 2, style = style)
            }
            site?.let {
                Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontXs.small, lineHeight = metrics.lineHeightSnug))
            }
        }
    }
}
