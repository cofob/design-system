package dev.cofob.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.gestures.animateTo
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Matrix
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlin.math.PI
import kotlin.math.tan

/**
 * Marker stroke behind text. Use it for one title in a view, or for the brand.
 *
 * @param animate draws the stroke when the text appears.
 */
@Composable
public fun CfBlueLine(
    text: String,
    modifier: Modifier = Modifier,
    animate: Boolean = false,
    rainbow: Boolean = false,
) {
    val marker = CofobTheme.colors.marker
    val scale = remember { Animatable(if (animate) 0.25f else 1f) }
    LaunchedEffect(Unit) { scale.animateTo(1f, tween(DURATION, easing = CfConstants.easeStandard)) }
    Text(
        text,
        modifier.padding(end = 4.dp).drawBehind { drawStroke(marker, scale.value, rainbow) },
        maxLines = 1,
    )
}

private fun DrawScope.drawStroke(marker: Color, scale: Float, rainbow: Boolean) {
    val stroke = Size(minOf(size.width * 0.75f, 288.dp.toPx()), size.height / 2)
    val rtl = layoutDirection == LayoutDirection.Rtl
    val start = if (rtl) -4.dp.toPx() else size.width + 4.dp.toPx() - stroke.width
    val top = size.height / 2 - maxOf(2.dp.toPx(), size.height * 0.07f)
    val brush = if (rainbow) {
        Brush.linearGradient(*rainbowStops, start = Offset(start, 0f), end = Offset(start + stroke.width, 0f))
    } else {
        SolidColor(marker)
    }
    withTransform({
        transform(
            Matrix().apply {
                val slope = -tan(6 * PI / 180).toFloat()
                val center = start + stroke.width / 2
                values[Matrix.SkewY] = slope
                values[Matrix.TranslateY] = -slope * center
            },
        )
        scale(scale, 1f, Offset(if (rtl) start else start + stroke.width, 0f))
    }) {
        drawRoundRect(brush, Offset(start, top), stroke, CornerRadius(stroke.height / 2))
    }
}

private const val DURATION = 750

private val rainbowStops = listOf(
    0xFFFF0000 to 0f..0.14f,
    0xFFFFA500 to 0.18f..0.30f,
    0xFFFFFF00 to 0.34f..0.46f,
    0xFF008000 to 0.50f..0.62f,
    0xFF0000FF to 0.66f..0.78f,
    0xFF4C0082 to 0.82f..1f,
).flatMap { (color, range) ->
    val tone = Color(color).copy(alpha = 0.565f)
    listOf(range.start to tone, range.endInclusive to tone)
}.toTypedArray()
