package dev.cofob.design

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.cofob.design.tokens.CfConstants

/**
 * Progress as a ring, for a small space.
 *
 * @param label name for screen readers.
 * @param valueLabel text in the ring. The default is the percentage.
 * @param animated the ring turns while the task runs.
 */
@Composable
public fun CfCircularProgress(
    value: Float,
    label: String,
    modifier: Modifier = Modifier,
    max: Float = 1f,
    size: CfSize = CfSize.Md,
    showValue: Boolean = true,
    valueLabel: String? = null,
    animated: Boolean = false,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val scale = metrics.densityScale
    val diameter = when (size) {
        CfSize.Sm -> maxOf(42.dp, 44.dp * scale)
        CfSize.Md -> maxOf(50.dp, 56.dp * scale)
        CfSize.Lg -> 72.dp * scale
    }
    val target = (value / max).coerceIn(0f, 1f)
    val fraction by animateFloatAsState(target, tween(CfConstants.durationNormal, easing = CfConstants.easeStandard), label = "value")
    val turn = if (animated) {
        rememberInfiniteTransition(label = "turn")
            .animateFloat(0f, 360f, infiniteRepeatable(tween(900, easing = LinearEasing)), label = "angle")
    } else {
        null
    }
    val text = valueLabel ?: formatPercent(target)
    Box(
        modifier
            .size(diameter)
            .clearAndSetSemantics {
                contentDescription = label
                stateDescription = text
                progressBarRangeInfo = ProgressBarRangeInfo(target, 0f..1f)
            }
            .drawBehind {
                // As in the 44 px drawing of the web.
                val line = this.size.width * 4 / 44
                val corner = Offset(line / 2, line / 2)
                val arc = Size(this.size.width - line, this.size.height - line)
                drawArc(colors.border, 0f, 360f, false, corner, arc, style = Stroke(line))
                if (fraction > 0) {
                    val start = (turn?.value ?: 0f) - 90f
                    drawArc(colors.accent, start, 360 * fraction, false, corner, arc, style = Stroke(line, cap = StrokeCap.Round))
                }
            },
        Alignment.Center,
    ) {
        if (showValue) {
            val fontSize = if (size == CfSize.Sm) 10.sp else metrics.fontXs.small
            Text(
                text,
                color = colors.textStrong,
                maxLines = 1,
                autoSize = TextAutoSize.StepBased(minFontSize = 8.sp, maxFontSize = fontSize),
                style = cfTextStyle(fontSize, CfConstants.fontWeightSemibold, lineHeight = 1f)
                    .copy(fontFeatureSettings = "tnum"),
                modifier = Modifier.padding(horizontal = diameter * 0.14f),
            )
        }
    }
}
