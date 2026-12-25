package dev.cofob.design

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** Spinner for a short wait with an unknown length. [label] is the name for screen readers. */
@Composable
public fun CfSpinner(
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    label: String = stringResource(R.string.cf_loading),
) {
    val metrics = CofobTheme.metrics
    val diameter = when (size) {
        CfSize.Sm -> metrics.icon4
        CfSize.Md -> metrics.icon5
        CfSize.Lg -> metrics.icon8
    }
    val named = modifier.semantics(mergeDescendants = true) { contentDescription = label }
    CofobTheme.style.renderers.Spinner(diameter, if (size == CfSize.Lg) 3.dp else 2.dp, named)
}

@Composable
internal fun CofobSpinner(diameter: Dp, line: Dp, modifier: Modifier) {
    val colors = CofobTheme.colors
    val angle by rememberInfiniteTransition(label = "spinner").animateFloat(
        0f,
        360f,
        infiniteRepeatable(tween(durationMillis = 700, easing = LinearEasing)),
        label = "angle",
    )
    Spacer(
        modifier
            .semantics { progressBarRangeInfo = ProgressBarRangeInfo.Indeterminate }
            .size(diameter)
            .drawBehind {
                val width = line.toPx()
                val arc = Size(size.width - width, size.height - width)
                val corner = Offset(width / 2, width / 2)
                drawArc(colors.border, 0f, 360f, useCenter = false, corner, arc, style = Stroke(width))
                drawArc(colors.accent, angle - 135f, 90f, useCenter = false, corner, arc, style = Stroke(width))
            },
    )
}

@Composable
internal fun SystemSpinner(diameter: Dp, line: Dp, modifier: Modifier) {
    CircularProgressIndicator(modifier.size(diameter), strokeWidth = line)
}
