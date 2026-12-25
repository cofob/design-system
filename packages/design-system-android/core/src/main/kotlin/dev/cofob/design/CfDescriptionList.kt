package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified
import dev.cofob.design.tokens.CfConstants

/**
 * One line of a [CfDescriptionList].
 *
 * @param detail text below the term.
 * @param total draws the line in bold.
 */
@Immutable
public class CfDescription(
    public val term: String,
    public val detail: String? = null,
    public val total: Boolean = false,
    public val content: @Composable () -> Unit,
) {
    public constructor(term: String, description: String, detail: String? = null, total: Boolean = false) :
        this(term, detail, total, { Text(description) })
}

/**
 * Names with their values.
 *
 * @param sideBySide puts the value next to the name. Without space for both, the value goes below it.
 * @param termWidth width of the names in [sideBySide].
 * @param alignEnd moves the values of [sideBySide] to the end, for numbers.
 * @param divided puts a line between the items.
 * @param minColumnWidth more than one column where the width is enough for columns of this width.
 */
@Composable
public fun CfDescriptionList(
    items: List<CfDescription>,
    modifier: Modifier = Modifier,
    sideBySide: Boolean = false,
    termWidth: Dp = 192.dp,
    alignEnd: Boolean = false,
    divided: Boolean = false,
    minColumnWidth: Dp = Dp.Unspecified,
) {
    val metrics = CofobTheme.metrics
    if (minColumnWidth.isSpecified && !divided) {
        BoxWithConstraints(modifier) {
            val columns = ((maxWidth + metrics.space4) / (minColumnWidth + metrics.space4)).toInt().coerceAtLeast(1)
            Column(verticalArrangement = Arrangement.spacedBy(metrics.space4)) {
                items.chunked(columns).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(metrics.space4)) {
                        row.forEach { DescriptionItem(it, sideBySide, termWidth, alignEnd, Modifier.weight(1f)) }
                        if (row.size < columns) Spacer(Modifier.weight((columns - row.size).toFloat()))
                    }
                }
            }
        }
        return
    }
    val gap = when {
        divided -> 0.dp
        sideBySide -> metrics.space3
        else -> metrics.space4
    }
    Column(modifier, Arrangement.spacedBy(gap)) {
        items.forEachIndexed { index, item ->
            if (divided && index > 0) HorizontalDivider(color = CofobTheme.colors.border)
            val padding = if (divided) {
                PaddingValues(
                    top = if (index == 0) 0.dp else metrics.space3,
                    bottom = if (index == items.lastIndex) 0.dp else metrics.space3,
                )
            } else {
                PaddingValues()
            }
            DescriptionItem(item, sideBySide, termWidth, alignEnd, Modifier.fillMaxWidth().padding(padding))
        }
    }
}

@Composable
private fun DescriptionItem(
    item: CfDescription,
    sideBySide: Boolean,
    termWidth: Dp,
    alignEnd: Boolean,
    modifier: Modifier = Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val small = cfTextStyle(metrics.fontSm.small)
    val term: @Composable (Modifier) -> Unit = { width ->
        Column(width) {
            Text(
                item.term,
                color = if (item.total) colors.textStrong else colors.textMuted,
                style = small.copy(
                    fontWeight = if (item.total) CfConstants.fontWeightSemibold else CfConstants.fontWeightMedium,
                ),
            )
            item.detail?.let { Text(it, color = colors.textMuted, style = small) }
        }
    }
    val value: @Composable () -> Unit = {
        val style = LocalTextStyle.current.copy(
            fontWeight = if (item.total) CfConstants.fontWeightSemibold else null,
            fontFeatureSettings = if (alignEnd) "tnum" else null,
            textAlign = if (alignEnd && sideBySide) TextAlign.End else TextAlign.Unspecified,
        )
        CompositionLocalProvider(LocalContentColor provides colors.textStrong, LocalTextStyle provides style) {
            item.content()
        }
    }
    val merged = modifier.semantics(mergeDescendants = true) {}
    if (!sideBySide) {
        Column(merged) {
            term(Modifier)
            value()
        }
        return
    }
    BoxWithConstraints(merged) {
        // The value needs at least 45% of the line.
        if (!alignEnd && maxWidth - termWidth - metrics.space4 < maxWidth * 0.45f && termWidth > 0.dp) {
            Column {
                term(Modifier)
                value()
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(metrics.space4)) {
                term(if (alignEnd) Modifier.alignByBaseline().weight(1f) else Modifier.alignByBaseline().width(termWidth))
                Box(if (alignEnd) Modifier.alignByBaseline() else Modifier.alignByBaseline().weight(1f)) { value() }
            }
        }
    }
}
