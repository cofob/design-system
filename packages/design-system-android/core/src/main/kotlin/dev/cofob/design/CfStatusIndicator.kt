package dev.cofob.design

import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.LayoutDirection
import dev.cofob.design.tokens.CfConstants

/**
 * State of a service or a device as a dot and a text.
 *
 * @param animated shows waves around the dot, for a state that is live.
 */
@Composable
public fun CfStatusIndicator(
    text: String,
    modifier: Modifier = Modifier,
    tone: CfTone = CfTone.Neutral,
    animated: Boolean = false,
) {
    val color = if (tone == CfTone.Neutral) CofobTheme.colors.textSubtle else toneColor(tone)
    val wave = if (animated) {
        rememberInfiniteTransition(label = "status").animateFloat(
            0f,
            1f,
            infiniteRepeatable(
                keyframes {
                    durationMillis = 2400
                    1f at 1680 using CfConstants.easeStandard
                },
            ),
            label = "wave",
        )
    } else {
        null
    }
    val fontSize = LocalTextStyle.current.fontSize
    Text(
        text,
        modifier
            .drawBehind {
                val radius = fontSize.toPx() * 0.3125f
                val line = fontSize.toPx() * 1.5f / 2
                val center = Offset(if (layoutDirection == LayoutDirection.Rtl) size.width - radius else radius, line)
                drawCircle(color, radius, center)
                wave?.let { drawCircle(color, radius * (1 + 1.2f * it.value), center, alpha = 0.5f * (1 - it.value)) }
            }
            .padding(start = with(LocalDensity.current) { (fontSize * 1.125f).toDp() }),
    )
}
