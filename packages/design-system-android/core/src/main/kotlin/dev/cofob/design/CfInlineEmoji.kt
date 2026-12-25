package dev.cofob.design

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.Placeholder
import androidx.compose.ui.text.PlaceholderVerticalAlign
import androidx.compose.ui.unit.em

private val EMOJI_SIZE = 1.25.em

/**
 * Emoji of the size of the text around it. To put it into a text, use [cfEmojiContent].
 *
 * @param contentDescription null if the emoji is only a decoration, or if the text already has its name.
 * @param tint for an emoji of one color, the color of the text.
 */
@Composable
public fun CfInlineEmoji(
    painter: Painter,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    tint: Color = Color.Unspecified,
) {
    val size = with(LocalDensity.current) { (LocalTextStyle.current.fontSize * EMOJI_SIZE.value).toDp() }
    Image(
        painter,
        contentDescription,
        modifier.size(size),
        contentScale = ContentScale.Fit,
        colorFilter = if (tint.isSpecified) ColorFilter.tint(tint) else null,
    )
}

/**
 * Place for an emoji in a text. Give the name of the emoji for screen readers as the alternate text of
 * `appendInlineContent`.
 */
public fun cfEmojiContent(emoji: @Composable () -> Unit): InlineTextContent =
    InlineTextContent(Placeholder(EMOJI_SIZE, EMOJI_SIZE, PlaceholderVerticalAlign.TextCenter)) { emoji() }
