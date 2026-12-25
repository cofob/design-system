package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.SecondaryScrollableTabRow
import androidx.compose.material3.SecondaryTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.TabIndicatorScope
import androidx.compose.material3.TabRowDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/** One tab of [CfTabs]. */
@Immutable
public class CfTab(
    public val id: String,
    public val label: String,
    public val enabled: Boolean = true,
    public val content: @Composable () -> Unit,
)

/**
 * Shows one of several views of the same thing. For the pages of a section, use [CfTabNav].
 *
 * A tap, Enter, or Space opens a tab. The arrow keys only move the focus.
 *
 * With a limited height, the content gets the height under the tabs. A [CfPanel] in a tab has no space around it.
 *
 * @param orientation with [CfOrientation.Vertical], the tabs are at the side of the content.
 */
@Composable
public fun CfTabs(
    tabs: List<CfTab>,
    selected: String,
    onSelectedChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    orientation: CfOrientation = CfOrientation.Horizontal,
) {
    val metrics = CofobTheme.metrics
    val items = tabs.map { TabItem(it.label, it.id == selected, it.enabled) { onSelectedChange(it.id) } }
    val group = Modifier.semantics { label?.let { contentDescription = it } }
    val states = rememberSaveableStateHolder()
    val panel: @Composable (Modifier, Dp) -> Unit = { place, space ->
        Slot(place, horizontal = 0.dp, vertical = space) {
            tabs.find { it.id == selected }?.let { states.SaveableStateProvider(it.id, it.content) }
        }
    }
    if (orientation == CfOrientation.Vertical) {
        Row(modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space5)) {
            VerticalTabs(items, group.weight(0.4f, fill = false))
            panel(Modifier.weight(0.6f), metrics.space2)
        }
    } else {
        BarLayout(modifier, top = { TabStrip(items, primary = false, group) }, fill = false) {
            panel(Modifier, metrics.space5)
        }
    }
}

/** [CfTabs] that keeps its own state. */
@Composable
public fun CfTabs(
    tabs: List<CfTab>,
    modifier: Modifier = Modifier,
    initiallySelected: String = tabs.first().id,
    label: String? = null,
    orientation: CfOrientation = CfOrientation.Horizontal,
) {
    var selected by rememberSaveable { mutableStateOf(initiallySelected) }
    CfTabs(tabs, selected, { selected = it }, modifier, label, orientation)
}

/** Links to the pages of one section. They scroll when there is no space for all. */
@Composable
public fun CfTabNav(items: List<CfNavItem>, modifier: Modifier = Modifier, label: String? = null) {
    TabStrip(
        items.map { TabItem(it.label, it.selected, true, it.onClick) },
        primary = true,
        modifier.semantics { label?.let { contentDescription = it } },
    )
}

private class TabItem(val label: String, val selected: Boolean, val enabled: Boolean, val onClick: () -> Unit)

@Composable
private fun TabStrip(tabs: List<TabItem>, primary: Boolean, modifier: Modifier) {
    val index = tabs.indexOfFirst { it.selected }
    if (CofobTheme.style == CfStyle.Cofob) {
        CofobTabStrip(tabs, index, modifier)
    } else {
        SystemTabStrip(tabs, index, primary, modifier)
    }
}

@Composable
private fun CofobTabStrip(tabs: List<TabItem>, index: Int, modifier: Modifier) {
    val colors = CofobTheme.colors
    PrimaryScrollableTabRow(
        index.coerceAtLeast(0),
        modifier.fillMaxWidth(),
        containerColor = Color.Transparent,
        edgePadding = 0.dp,
        indicator = {
            if (index >= 0) Box(Modifier.tabIndicatorOffset(index).height(3.dp).background(colors.marker))
        },
        divider = { HorizontalDivider(color = colors.border) },
        minTabWidth = 0.dp,
    ) {
        tabs.forEach { tab ->
            val interactionSource = remember { MutableInteractionSource() }
            Tab(
                tab.selected,
                tab.onClick,
                enabled = tab.enabled,
                selectedContentColor = colors.textStrong,
                unselectedContentColor = if (interactionSource.isHighlighted()) colors.textStrong else colors.textMuted,
                interactionSource = interactionSource,
            ) {
                TabLabel(tab, interactionSource, Modifier)
            }
        }
    }
}

@Composable
private fun TabLabel(tab: TabItem, interactionSource: InteractionSource, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    // The ring is inside the tab, because the row cuts it off outside.
    val ring = metrics.focusWidth + metrics.focusOffset
    Text(
        tab.label,
        modifier
            .padding(ring)
            .focusRing(interactionSource, metrics.radiusSm)
            .padding(metrics.space4 - ring, metrics.space3 - ring)
            .alpha(if (tab.enabled) 1f else 0.52f),
        style = cfTextStyle(metrics.fontMd.small, CfConstants.fontWeightSemibold),
    )
}

@Composable
private fun SystemTabStrip(tabs: List<TabItem>, index: Int, primary: Boolean, modifier: Modifier) {
    val selected = index.coerceAtLeast(0)
    val indicator: @Composable TabIndicatorScope.() -> Unit = {
        val place = Modifier.tabIndicatorOffset(selected, matchContentSize = primary)
        when {
            index < 0 -> Unit
            primary -> TabRowDefaults.PrimaryIndicator(place, width = Dp.Unspecified)
            else -> TabRowDefaults.SecondaryIndicator(place)
        }
    }
    val content: @Composable () -> Unit = {
        tabs.forEach { tab ->
            Tab(
                tab.selected,
                tab.onClick,
                Modifier.alpha(if (tab.enabled) 1f else 0.38f),
                tab.enabled,
                text = { Text(tab.label, overflow = TextOverflow.Ellipsis, maxLines = 1) },
                unselectedContentColor = CofobTheme.colors.textMuted,
            )
        }
    }
    val row = modifier.fillMaxWidth()
    // The color of the parent, for example of a panel.
    val container = Color.Transparent
    when {
        tabs.size > 3 && primary ->
            PrimaryScrollableTabRow(selected, row, containerColor = container, edgePadding = 0.dp, indicator = indicator, tabs = content)

        tabs.size > 3 ->
            SecondaryScrollableTabRow(selected, row, containerColor = container, edgePadding = 0.dp, indicator = indicator, tabs = content)

        primary -> PrimaryTabRow(selected, row, containerColor = container, indicator = indicator, tabs = content)

        else -> SecondaryTabRow(selected, row, containerColor = container, indicator = indicator, tabs = content)
    }
}

/** Material has no tabs at the side. */
@Composable
private fun VerticalTabs(tabs: List<TabItem>, modifier: Modifier) {
    val colors = CofobTheme.colors
    val line = if (CofobTheme.style == CfStyle.Cofob) colors.marker else colors.accent
    Row(modifier.height(IntrinsicSize.Min)) {
        Column(Modifier.width(IntrinsicSize.Max).selectableGroup()) {
            tabs.forEach { tab ->
                val interactionSource = remember { MutableInteractionSource() }
                Row(
                    Modifier
                        .fillMaxWidth()
                        .selectable(tab.selected, interactionSource, clickIndication(), tab.enabled, Role.Tab, tab.onClick)
                        .heightIn(min = LocalMinimumInteractiveComponentSize.current)
                        .height(IntrinsicSize.Min),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    val strong = tab.selected || interactionSource.isHighlighted()
                    CompositionLocalProvider(LocalContentColor provides if (strong) colors.textStrong else colors.textMuted) {
                        TabLabel(tab, interactionSource, Modifier.weight(1f))
                    }
                    if (tab.selected) Box(Modifier.width(3.dp).fillMaxHeight().background(line))
                }
            }
        }
        VerticalDivider(color = colors.border)
    }
}
