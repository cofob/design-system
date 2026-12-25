package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Says why a list or a page is empty, and what to do.
 *
 * @param action a button for the next step.
 */
@Composable
public fun CfEmptyState(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    icon: (@Composable () -> Unit)? = null,
    action: (@Composable () -> Unit)? = null,
    content: (@Composable ColumnScope.() -> Unit)? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val radius = metrics.radiusXl
    val framed = LocalEmptyStateFrame.current
    Column(
        modifier
            .fillMaxWidth()
            .drawBehind {
                if (!framed) return@drawBehind
                val line = 1.dp.toPx()
                val dash = PathEffect.dashPathEffect(floatArrayOf(3 * line, 3 * line))
                drawRoundRect(
                    colors.borderStrong,
                    Offset(line / 2, line / 2),
                    Size(size.width - line, size.height - line),
                    CornerRadius(radius.toPx()),
                    Stroke(line, pathEffect = dash),
                )
            }
            .padding(if (framed) PaddingValues(metrics.space6, metrics.space10) else PaddingValues()),
        Arrangement.spacedBy(metrics.space3),
        Alignment.CenterHorizontally,
    ) {
        ProvideTextStyle(TextStyle(textAlign = TextAlign.Center)) {
            icon?.let { IconBox(metrics.icon6, it) }
            Text(
                title,
                Modifier.semantics { heading() },
                color = colors.textStrong,
                style = cfTextStyle(metrics.fontXl.fluid, CfConstants.fontWeightSemibold)
                    .copy(textAlign = TextAlign.Center),
            )
            description?.let { Text(it, Modifier.widthIn(max = 544.dp), color = colors.textMuted) }
            content?.invoke(this)
            action?.invoke()
        }
    }
}

/** False in a table, which has its own frame. */
internal val LocalEmptyStateFrame = compositionLocalOf { true }
