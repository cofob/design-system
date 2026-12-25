package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * An event of a [CfTimeline].
 *
 * @param title a text or a [CfLink].
 * @param time when it happened, for example a [CfRelativeTime].
 * @param toneLabel says to screen readers what [tone] means.
 * @param marker an icon or a number instead of the dot.
 */
@Immutable
public class CfTimelineItem(
    public val title: @Composable () -> Unit,
    public val time: (@Composable () -> Unit)? = null,
    public val tone: CfTone = CfTone.Neutral,
    public val toneLabel: String? = null,
    public val marker: (@Composable () -> Unit)? = null,
    public val content: (@Composable () -> Unit)? = null,
) {
    public constructor(
        title: String,
        time: String? = null,
        tone: CfTone = CfTone.Neutral,
        toneLabel: String? = null,
        marker: (@Composable () -> Unit)? = null,
        content: (@Composable () -> Unit)? = null,
    ) : this({ Text(title) }, time?.let { { Text(it) } }, tone, toneLabel, marker, content)
}

/** Events in the order of time. For steps that people do, use [CfStepper]. */
@Composable
public fun CfTimeline(items: List<CfTimelineItem>, modifier: Modifier = Modifier) {
    val metrics = CofobTheme.metrics
    Column(modifier.semantics { collectionInfo = CollectionInfo(items.size, 1) }) {
        items.forEachIndexed { index, item ->
            TimelineRow(
                item,
                last = index == items.lastIndex,
                Modifier.semantics { collectionItemInfo = CollectionItemInfo(index, 1, 0, 1) },
                metrics.space6,
            )
        }
    }
}

@Composable
private fun TimelineRow(item: CfTimelineItem, last: Boolean, modifier: Modifier, markerSize: Dp) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Row(
        modifier.drawBehind {
            if (last) return@drawBehind
            val half = markerSize.toPx() / 2
            val x = if (layoutDirection == LayoutDirection.Rtl) size.width - half else half
            val gap = metrics.space1.toPx()
            drawLine(
                colors.borderStrong,
                Offset(x, markerSize.toPx() + gap),
                Offset(x, size.height - gap),
                1.dp.toPx(),
            )
        },
        Arrangement.spacedBy(metrics.space3),
    ) {
        TimelineMarker(item, markerSize)
        Column(Modifier.weight(1f).padding(bottom = if (last) 0.dp else metrics.space6)) {
            item.time?.let { time ->
                CompositionLocalProvider(
                    LocalContentColor provides colors.textMuted,
                    LocalTextStyle provides cfTextStyle(metrics.fontSm.small),
                    content = time,
                )
            }
            CompositionLocalProvider(
                LocalContentColor provides colors.textStrong,
                LocalTextStyle provides LocalTextStyle.current.copy(fontWeight = CfConstants.fontWeightSemibold),
            ) {
                Box(Modifier.semantics(mergeDescendants = true) { item.toneLabel?.let { stateDescription = it } }) { item.title() }
            }
            item.content?.let {
                CompositionLocalProvider(LocalContentColor provides colors.textMuted) {
                    Box(Modifier.padding(top = metrics.space1)) { it() }
                }
            }
        }
    }
}

@Composable
private fun TimelineMarker(item: CfTimelineItem, size: Dp) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val filled = item.tone != CfTone.Neutral && item.tone != CfTone.Accent
    val color = when {
        item.tone != CfTone.Neutral -> toneColor(item.tone)
        item.marker == null -> colors.textSubtle
        else -> colors.textMuted
    }
    val container = when {
        filled -> toneSurface(item.tone)
        item.marker != null -> colors.surfaceRaised
        else -> Color.Transparent
    }
    val border = when {
        filled -> toneBorder(item.tone)
        item.marker != null && item.tone == CfTone.Neutral -> colors.borderStrong
        else -> Color.Transparent
    }
    Box(
        Modifier
            .size(size)
            .background(container, CircleShape)
            .border(1.dp, border, CircleShape),
        Alignment.Center,
    ) {
        if (item.marker == null) {
            Spacer(Modifier.size(10.dp * metrics.densityScale).background(color, CircleShape))
        } else {
            CompositionLocalProvider(
                LocalContentColor provides color,
                LocalTextStyle provides cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightBold, lineHeight = 1f),
            ) { IconBox(metrics.icon3_5, item.marker) }
        }
    }
}
