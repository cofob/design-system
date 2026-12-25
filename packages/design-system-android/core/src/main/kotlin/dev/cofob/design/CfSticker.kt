package dev.cofob.design

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Short label that looks like a sticker on the page.
 *
 * @param rotation degrees, from -6 to 6.
 */
@Composable
public fun CfSticker(text: String, modifier: Modifier = Modifier, tone: CfTone = CfTone.Accent, rotation: Float = -3f) {
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusMd)
    val color = if (tone == CfTone.Neutral) CofobTheme.colors.text else toneColor(tone)
    Text(
        text,
        modifier
            .rotate(rotation)
            .shadows(shadowXs(), shape)
            .background(toneSurface(tone), shape)
            .border(1.dp, if (tone == CfTone.Accent) CofobTheme.colors.infoBorder else toneBorder(tone), shape)
            .padding(metrics.space2, metrics.space1),
        color,
        style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightSemibold),
    )
}

/** Picture that looks like a sticker on the page. */
@Composable
public fun CfSticker(painter: Painter, contentDescription: String?, modifier: Modifier = Modifier, rotation: Float = -3f) {
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusMd)
    val size = (LocalWindowInfo.current.containerDpSize.width * 0.32f).coerceIn(128.dp, 160.dp) * metrics.densityScale
    Box(modifier.size(size).rotate(rotation)) {
        // Not below the picture, because its background can be transparent.
        val outside = Modifier.drawWithCache {
            val area = Path().apply { addOutline(shape.createOutline(this@drawWithCache.size, layoutDirection, this@drawWithCache)) }
            onDrawWithContent { clipPath(area, ClipOp.Difference) { this@onDrawWithContent.drawContent() } }
        }
        Box(Modifier.matchParentSize().then(outside).shadows(shadowSm(), shape))
        Image(painter, contentDescription, Modifier.matchParentSize().clip(shape), contentScale = ContentScale.Fit)
    }
}
