package dev.cofob.design

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale

/**
 * Image with the width of its parent.
 *
 * @param contentDescription text for screen readers. Null for a decoration.
 * @param darkImage image for the dark theme.
 * @param aspectRatio width divided by height. The default is the ratio of the image.
 * @param contentScale how the image fills [aspectRatio].
 */
@Composable
public fun CfResponsiveImage(
    image: Painter,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    darkImage: Painter? = null,
    aspectRatio: Float? = null,
    contentScale: ContentScale = ContentScale.Crop,
    caption: String? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val painter = if (LocalCfDark.current && darkImage != null) darkImage else image
    val natural = painter.intrinsicSize.let {
        if (it.isSpecified && it.width > 0 && it.height > 0) it.width / it.height else null
    }
    val shape = RoundedCornerShape(metrics.radiusLg)
    Column(modifier, Arrangement.spacedBy(metrics.space2)) {
        val ratio = aspectRatio ?: natural
        Image(
            painter,
            contentDescription,
            Modifier
                .fillMaxWidth()
                .then(if (ratio == null) Modifier else Modifier.aspectRatio(ratio))
                .clip(shape)
                .background(colors.surfaceMuted),
            contentScale = contentScale,
        )
        caption?.let { Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small)) }
    }
}
