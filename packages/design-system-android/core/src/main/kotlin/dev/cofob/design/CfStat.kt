package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import dev.cofob.design.tokens.CfConstants

public enum class CfTrendDirection { Up, Down, Flat }

/** Change of a [CfStat]. [label] says the direction to screen readers. The [tone] is not always the direction. */
@Immutable
public class CfTrend(
    public val value: String,
    public val direction: CfTrendDirection,
    public val tone: CfTone = CfTone.Neutral,
    public val label: String? = null,
)

/** One number with its name. [description] is below it, for example a link or the time of the comparison. */
@Composable
public fun CfStat(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    unit: String? = null,
    trend: CfTrend? = null,
    size: CfSize = CfSize.Md,
    description: (@Composable () -> Unit)? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val fontSize = when (size) {
        CfSize.Sm -> metrics.fontXl
        CfSize.Md -> metrics.font2xl
        CfSize.Lg -> metrics.font3xl
    }.fluid
    val unitSize = if (fontSize.value * 0.5f < metrics.fontSm.small.value) metrics.fontSm.small else fontSize * 0.5f
    Column(modifier.semantics(mergeDescendants = true) {}, Arrangement.spacedBy(metrics.space1)) {
        val small = cfTextStyle(metrics.fontSm.small)
        Text(label, color = colors.textMuted, style = small.copy(fontWeight = CfConstants.fontWeightMedium))
        Text(
            buildAnnotatedString {
                append(value)
                unit?.let {
                    val style = SpanStyle(colors.textMuted, unitSize, CfConstants.fontWeightSemibold, letterSpacing = 0.em)
                    withStyle(style) { append(" $it") }
                }
            },
            color = colors.textStrong,
            letterSpacing = CfConstants.letterSpacingTight,
            style = cfTextStyle(fontSize, CfConstants.fontWeightBold, metrics.lineHeightTight),
        )
        if (trend != null || description != null) {
            FlowRow(
                Modifier.padding(top = metrics.space1),
                Arrangement.spacedBy(metrics.space2),
                Arrangement.spacedBy(metrics.space1),
                Alignment.CenterVertically,
            ) {
                trend?.let { Trend(it) }
                CompositionLocalProvider(LocalContentColor provides colors.textMuted, LocalTextStyle provides small) {
                    description?.invoke()
                }
            }
        }
    }
}

@Composable
private fun Trend(trend: CfTrend) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val neutral = trend.tone == CfTone.Neutral
    val direction = trend.label ?: when (trend.direction) {
        CfTrendDirection.Up -> stringResource(R.string.cf_trend_up)
        CfTrendDirection.Down -> stringResource(R.string.cf_trend_down)
        CfTrendDirection.Flat -> stringResource(R.string.cf_trend_flat)
    }
    val icon = when (trend.direction) {
        CfTrendDirection.Up -> CfIcons.ArrowUp
        CfTrendDirection.Down -> CfIcons.ArrowDown
        CfTrendDirection.Flat -> CfIcons.Minus
    }
    Row(
        Modifier
            .background(toneSurface(trend.tone), CircleShape)
            .border(1.dp, if (neutral) colors.border else Color.Transparent, CircleShape)
            .padding(horizontal = metrics.space2, vertical = metrics.space0_5),
        Arrangement.spacedBy(metrics.space1),
        Alignment.CenterVertically,
    ) {
        val color = if (neutral) colors.textMuted else toneColor(trend.tone)
        CompositionLocalProvider(LocalContentColor provides color, LocalTextStyle provides badgeTextStyle(CfSize.Md)) {
            TextSizedIcon { Icon(icon, direction) }
            Text(trend.value)
        }
    }
}
