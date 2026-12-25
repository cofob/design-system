package dev.cofob.design

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DrawerDefaults
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.movableContentOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.navigationevent.compose.LocalNavigationEventDispatcherOwner
import androidx.navigationevent.compose.rememberNavigationEventDispatcherOwner
import dev.cofob.design.tokens.CfConstants
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/** Links under one label in [CfSidebar]. */
@Immutable
public class CfSidebarGroup(
    public val id: String,
    public val items: List<CfNavItem>,
    public val label: String? = null,
    public val collapsible: Boolean = false,
    public val initiallyOpen: Boolean = true,
)

/**
 * Groups of links at the side of a screen. [CfSidebarScaffold] puts it into a drawer on a phone. The list scrolls to the
 * selected link.
 *
 * @param footer is at the end of the sidebar and does not scroll.
 */
@Composable
public fun CfSidebar(
    groups: List<CfSidebarGroup>,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_navigation),
    header: (@Composable () -> Unit)? = null,
    footer: (@Composable () -> Unit)? = null,
) {
    val metrics = CofobTheme.metrics
    val edge = Modifier.fillMaxWidth().padding(horizontal = metrics.space3)
    BarLayout(
        modifier.width(256.dp * metrics.densityScale).semantics { paneTitle = label }.padding(metrics.space4),
        top = { header?.let { Box(edge.padding(bottom = metrics.space5)) { it() } } },
        bottom = {
            footer?.let {
                HorizontalDivider(Modifier.padding(vertical = metrics.space4), color = CofobTheme.colors.border)
                Box(edge) { it() }
            }
        },
        fill = footer != null,
    ) {
        val scroll = rememberScrollState()
        val current = groups.firstNotNullOfOrNull { group -> group.items.find { it.selected }?.let { group.id to it.label } }
        // The place of the selected link in the list.
        var selected by remember(current) { mutableStateOf<ClosedFloatingPointRange<Float>?>(null) }
        var list by remember { mutableStateOf<LayoutCoordinates?>(null) }
        LaunchedEffect(current) {
            val link = snapshotFlow { selected.takeIf { scroll.viewportSize > 0 } }.filterNotNull().first()
            val visible = scroll.value.toFloat()..(scroll.value + scroll.viewportSize).toFloat()
            // The link gets into the middle, so that people see its neighbors.
            if (link.start !in visible || link.endInclusive !in visible) {
                scroll.scrollTo(((link.start + link.endInclusive - scroll.viewportSize) / 2).roundToInt())
            }
        }
        Column(
            Modifier.withFocusSpace(metrics.focusWidth + metrics.focusOffset) { verticalScroll(scroll).onPlaced { list = it } },
            Arrangement.spacedBy(metrics.space5),
        ) {
            val onSelectedPlaced = { link: LayoutCoordinates ->
                list?.takeIf { it.isAttached }?.localBoundingBoxOf(link, clipBounds = false)?.let { selected = it.top..it.bottom }
                Unit
            }
            groups.forEach { key(it.id) { SidebarGroup(it, onSelectedPlaced) } }
        }
    }
}

/**
 * [CfSidebar] beside the [content] from 768 dp, and in a drawer on narrower screens.
 *
 * @param content gets a function that opens the drawer, or null while the sidebar is visible.
 */
@Composable
public fun CfSidebarScaffold(
    groups: List<CfSidebarGroup>,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_navigation),
    header: (@Composable () -> Unit)? = null,
    footer: (@Composable () -> Unit)? = null,
    content: @Composable (openMenu: (() -> Unit)?) -> Unit,
) {
    val colors = CofobTheme.colors
    val currentContent by rememberUpdatedState(content)
    // Keeps its state when the window gets a different width.
    val page = remember { movableContentOf { openMenu: (() -> Unit)? -> currentContent(openMenu) } }
    BoxWithConstraints(modifier.background(colors.canvas)) {
        if (maxWidth >= 768.dp) {
            val side = WindowInsets.safeDrawing.only(WindowInsetsSides.Start)
            Row {
                CfSidebar(
                    groups,
                    Modifier.fillMaxHeight().windowInsetsPadding(side.union(WindowInsets.safeDrawing.only(WindowInsetsSides.Vertical))),
                    label,
                    header,
                    footer,
                )
                VerticalDivider(color = colors.border)
                Box(Modifier.weight(1f).consumeWindowInsets(side)) { page(null) }
            }
        } else {
            val drawer = rememberDrawerState(DrawerValue.Closed)
            val scope = rememberCoroutineScope()
            val focus = remember { FocusRequester() }
            var pageFocused by remember { mutableStateOf(false) }
            // The drawer of Material does not return the focus.
            LaunchedEffect(drawer) {
                snapshotFlow { drawer.currentValue }.drop(1).filter { it == DrawerValue.Closed }.collect {
                    if (!pageFocused) focus.restoreFocusedChild()
                }
            }
            ModalNavigationDrawer(
                drawerContent = {
                    ModalDrawerSheet(
                        drawer,
                        drawerShape = if (CofobTheme.style == CfStyle.Cofob) RectangleShape else DrawerDefaults.shape,
                        drawerContainerColor = colors.surfaceRaised,
                        drawerContentColor = colors.text,
                    ) {
                        val closing = groups.map { it.onEachClick { scope.launch { drawer.close() } } }
                        CfSidebar(closing, Modifier.fillMaxWidth(), label, header, footer)
                    }
                },
                drawerState = drawer,
                scrimColor = colors.overlay,
            ) {
                // While the drawer is open, the back gesture closes it and does nothing on the page.
                val back = rememberNavigationEventDispatcherOwner(
                    enabled = drawer.isClosed,
                    parent = LocalNavigationEventDispatcherOwner.current,
                )
                CompositionLocalProvider(LocalNavigationEventDispatcherOwner provides back) {
                    Box(Modifier.onFocusChanged { pageFocused = it.hasFocus }.focusRequester(focus).focusGroup()) {
                        page {
                            focus.saveFocusedChild()
                            scope.launch { drawer.open() }
                        }
                    }
                }
            }
        }
    }
}

/** Makes [area], which clips its content, larger by [space] above and below, so that the focus rings in it stay whole. */
private fun Modifier.withFocusSpace(space: Dp, area: Modifier.() -> Modifier) = layout { measurable, constraints ->
    val extra = space.roundToPx()
    val placeable = measurable.measure(constraints.offset(vertical = 2 * extra))
    layout(placeable.width, placeable.height - 2 * extra) { placeable.place(0, -extra) }
}.area().padding(vertical = space)

private fun CfSidebarGroup.onEachClick(action: () -> Unit) = CfSidebarGroup(
    id,
    items.map { item ->
        CfNavItem(item.label, item.selected, item.icon, item.badge) {
            action()
            item.onClick()
        }
    },
    label,
    collapsible,
    initiallyOpen,
)

@Composable
private fun SidebarGroup(group: CfSidebarGroup, onSelectedPlaced: (LayoutCoordinates) -> Unit) {
    val metrics = CofobTheme.metrics
    var open by rememberSaveable { mutableStateOf(group.initiallyOpen) }
    Column(verticalArrangement = Arrangement.spacedBy(metrics.space0_5)) {
        group.label?.let { label ->
            if (group.collapsible) GroupToggle(label, open) { open = it } else GroupLabel(label, Modifier)
        }
        AnimatedVisibility(open || !group.collapsible) {
            Column(Modifier.selectableGroup(), Arrangement.spacedBy(metrics.space0_5)) {
                group.items.forEach { SidebarItem(it, if (it.selected) Modifier.onPlaced(onSelectedPlaced) else Modifier) }
            }
        }
    }
}

@Composable
private fun GroupToggle(label: String, open: Boolean, onOpenChange: (Boolean) -> Unit) {
    val interactionSource = remember { MutableInteractionSource() }
    val expandText = stringResource(R.string.cf_expand)
    val collapseText = stringResource(R.string.cf_collapse)
    GroupLabel(
        label,
        Modifier
            .focusRing(interactionSource, CofobTheme.metrics.radiusMd)
            .clickable(interactionSource, clickIndication(), role = Role.Button) { onOpenChange(!open) }
            .semantics {
                if (open) {
                    collapse(collapseText) {
                        onOpenChange(false)
                        true
                    }
                } else {
                    expand(expandText) {
                        onOpenChange(true)
                        true
                    }
                }
            }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current),
    ) {
        val rotation by animateFloatAsState(if (open) 180f else 0f, label = "arrow")
        Icon(CfIcons.ChevronDown, contentDescription = null, Modifier.size(CofobTheme.metrics.icon4).rotate(rotation))
    }
}

@Composable
private fun GroupLabel(label: String, modifier: Modifier, arrow: @Composable () -> Unit = {}) {
    val metrics = CofobTheme.metrics
    Row(
        modifier.fillMaxWidth().padding(metrics.space3, metrics.space1_5),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides CofobTheme.colors.textMuted) {
            Text(
                label,
                Modifier.weight(1f).semantics { heading() },
                style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightSemibold),
            )
            arrow()
        }
    }
}

@Composable
private fun SidebarItem(item: CfNavItem, modifier: Modifier) {
    if (CofobTheme.style == CfStyle.Cofob) {
        CofobSidebarItem(item, modifier)
    } else {
        NavigationDrawerItem(
            label = { Text(item.label) },
            selected = item.selected,
            onClick = item.onClick,
            modifier = modifier,
            icon = item.icon?.let { icon -> { IconBox(CofobTheme.metrics.icon6, icon) } },
            badge = item.badge?.let { { Text(it) } },
        )
    }
}

@Composable
private fun CofobSidebarItem(item: CfNavItem, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    val container = when {
        item.selected -> colors.accentSoft
        highlighted -> colors.surfaceMuted
        else -> Color.Transparent
    }
    Row(
        modifier
            .focusRing(interactionSource, metrics.radiusMd)
            .fillMaxWidth()
            .background(container, RoundedCornerShape(metrics.radiusMd))
            .selectable(item.selected, interactionSource, indication = null, role = Role.Tab, onClick = item.onClick)
            .heightIn(min = maxOf(metrics.controlHeightSm, LocalMinimumInteractiveComponentSize.current))
            .padding(metrics.space3, metrics.space1_5),
        Arrangement.spacedBy(metrics.space3),
        Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides if (item.selected) colors.accent else colors.text) {
            item.icon?.let { IconBox(metrics.icon5, it) }
            Text(
                item.label,
                Modifier.weight(1f),
                fontWeight = if (item.selected) CfConstants.fontWeightSemibold else null,
            )
        }
        item.badge?.let { CfBadge(it) }
    }
}
