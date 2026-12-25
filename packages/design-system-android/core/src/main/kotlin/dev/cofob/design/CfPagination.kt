package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.coerceIn
import dev.cofob.design.tokens.CfConstants

/**
 * Buttons for the pages of a long list. In an app, a lazy list that loads more is often better.
 *
 * @param page the current page, from 1.
 * @param siblingCount number of pages on each side of the current one.
 * @param pageLabel text of a page.
 * @param pageDescription name of a page for screen readers.
 */
@Composable
public fun CfPagination(
    page: Int,
    totalPages: Int,
    onPageChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    siblingCount: Int = 1,
    previousLabel: String = stringResource(R.string.cf_previous),
    nextLabel: String = stringResource(R.string.cf_next),
    pageLabel: (Int) -> String = { "$it" },
    pageDescription: String = stringResource(R.string.cf_page),
) {
    val metrics = CofobTheme.metrics
    FlowRow(
        modifier.selectableGroup(),
        Arrangement.spacedBy(metrics.space1),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        PageButton(previousLabel, enabled = page > 1) { onPageChange((page - 1).coerceIn(1, totalPages)) }
        val pages = visiblePages(page, totalPages, siblingCount)
        pages.forEachIndexed { index, number ->
            if (index > 0 && number > pages[index - 1] + 1) {
                Box(Modifier.size(metrics.controlHeightMd), Alignment.Center) {
                    Text("…", Modifier.clearAndSetSemantics {}, CofobTheme.colors.textMuted)
                }
            }
            val label = pageLabel(number)
            PageButton(label, current = number == page, description = "$pageDescription $label") { onPageChange(number) }
        }
        PageButton(nextLabel, enabled = page < totalPages) { onPageChange(page + 1) }
    }
}

/** The first page, the last page, and the pages around the current one. */
internal fun visiblePages(page: Int, totalPages: Int, siblingCount: Int): List<Int> {
    val visible = sortedSetOf<Int>()
    if (totalPages >= 1) visible += listOf(1, totalPages)
    visible += (page - siblingCount).coerceAtLeast(1)..(page + siblingCount).coerceAtMost(totalPages)
    // An ellipsis for one page takes the same space as the page.
    visible += visible.filter { it + 2 in visible }.map { it + 1 }
    return visible.toList()
}

@Composable
private fun PageButton(
    text: String,
    enabled: Boolean = true,
    current: Boolean? = null,
    description: String? = null,
    onClick: () -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    val shape = RoundedCornerShape(metrics.radiusMd)
    val click = if (current == null) {
        Modifier.clickable(interactionSource, clickIndication(), enabled, role = Role.Button, onClick = onClick)
    } else {
        Modifier.selectable(current, interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
    }
    Box(
        Modifier
            .minimumInteractiveComponentSize()
            .alpha(if (enabled) 1f else 0.5f)
            .focusRing(interactionSource, metrics.radiusMd)
            .clip(shape)
            .background(
                when {
                    current == true -> colors.accent
                    highlighted && enabled -> colors.surfaceMuted
                    else -> Color.Transparent
                },
            )
            .then(click)
            .semantics { description?.let { contentDescription = it } }
            .defaultMinSize(metrics.controlHeightMd, metrics.controlHeightMd)
            .padding(horizontal = metrics.space2),
        Alignment.Center,
    ) {
        Text(
            text,
            if (description == null) Modifier else Modifier.clearAndSetSemantics {},
            if (current == true) colors.accentContrast else colors.text,
            fontWeight = if (current == true) CfConstants.fontWeightSemibold else null,
        )
    }
}
