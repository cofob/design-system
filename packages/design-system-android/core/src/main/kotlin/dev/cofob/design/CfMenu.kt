package dev.cofob.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CheckableDropdownMenuItem
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenuGroup
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.DropdownMenuPopup
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MenuDefaults
import androidx.compose.material3.MenuItemShapes
import androidx.compose.material3.SelectableDropdownMenuItem
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified
import dev.cofob.design.tokens.CfConstants

/** An item or a group of items in a [CfDropdownMenu] or a [CfContextMenu]. */
public sealed interface CfMenuEntry

public enum class CfMenuItemType { Action, Checkbox, Radio }

/**
 * An item of a menu.
 *
 * @param shortcut keys for a hardware keyboard, for example `mod+c`. The menu only shows them.
 * @param checked state of a checkbox or a radio item.
 * @param keepOpen the menu stays open after a click.
 * @param submenu items that replace the menu after a click.
 */
@Immutable
public class CfMenuItem(
    public val id: String,
    public val label: String,
    public val icon: (@Composable () -> Unit)? = null,
    public val shortcut: String? = null,
    public val enabled: Boolean = true,
    public val destructive: Boolean = false,
    public val type: CfMenuItemType = CfMenuItemType.Action,
    public val checked: Boolean = false,
    public val keepOpen: Boolean = false,
    public val submenu: List<CfMenuEntry> = emptyList(),
) : CfMenuEntry

/** Items with a common title, or a separated part of the menu without a title. */
@Immutable
public class CfMenuGroup(
    public val id: String,
    public val label: String? = null,
    public val items: List<CfMenuItem>,
) : CfMenuEntry

/** Items next to each other without a group are a group without a title. */
internal fun menuGroups(entries: List<CfMenuEntry>): List<CfMenuGroup> = buildList {
    var loose = emptyList<CfMenuItem>()
    fun flush() {
        if (loose.isNotEmpty()) add(CfMenuGroup(loose.first().id, items = loose))
        loose = emptyList()
    }
    entries.forEach { entry ->
        when (entry) {
            is CfMenuItem -> loose = loose + entry
            is CfMenuGroup -> {
                flush()
                add(entry)
            }
        }
    }
    flush()
}

/** `mod+shift+p` is `Ctrl+Shift+P`, and the sequence `g n` is `G N`. */
internal fun formatShortcut(shortcut: String): String =
    if (' ' in shortcut) shortcut.split(' ').joinToString(" ", transform = ::keyName)
    else shortcut.split('+').joinToString("+", transform = ::keyName)

private fun keyName(key: String) = if (key == "mod") "Ctrl" else key.replaceFirstChar { it.uppercase() }

/** The menu of Material at [position]. */
@Composable
internal fun MenuPopup(
    open: Boolean,
    onDismissRequest: () -> Unit,
    position: FloatingPosition,
    items: List<CfMenuEntry>,
    onSelect: (CfMenuItem) -> Unit,
    label: String,
    size: CfSize,
    modifier: Modifier = Modifier,
) {
    val metrics = CofobTheme.metrics
    // The ids of the open submenus. The menu starts at the first level each time.
    var path by remember { mutableStateOf(emptyList<String>()) }
    // As on the web, 12 entries. They are higher here.
    val entry = LocalMinimumInteractiveComponentSize.current.let { if (it.isSpecified) maxOf(it, 32.dp) else 32.dp }
    val parent = path.fold(null as CfMenuItem?) { parent, id -> menuItems(parent?.submenu ?: items).find { it.id == id } }
    val back = parent?.let {
        CfMenuItem(BACK, it.label, { Icon(CfIcons.ArrowLeft, stringResource(R.string.cf_back)) })
    }
    val groups = listOfNotNull(back?.let { CfMenuGroup(BACK, items = listOf(it)) }) + menuGroups(parent?.submenu ?: items)
    val entries = groups.flatMap { it.items }
    val keys = rememberMenuKeys(entries.map { it.label }, entries.map { it.enabled })
    // The entry that gets the focus when the level of the menu changes.
    var next by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(open) {
        if (open) {
            next = null
            path = emptyList()
        }
    }
    LaunchedEffect(path) { next?.let { id -> keys.focus(entries.indexOfFirst { it.id == id }) } }
    val goBack = {
        next = path.last()
        path = path.dropLast(1)
    }
    val enter = { item: CfMenuItem ->
        next = menuItems(item.submenu).find { it.enabled }?.id
        path = path + item.id
    }
    val (forward, backward) = when (LocalLayoutDirection.current) {
        LayoutDirection.Ltr -> Key.DirectionRight to Key.DirectionLeft
        LayoutDirection.Rtl -> Key.DirectionLeft to Key.DirectionRight
    }
    val levels = Modifier.onPreviewKeyEvent { event ->
        val opens = entries.getOrNull(keys.focused)?.takeIf { it.submenu.isNotEmpty() && event.key == forward }
        val closes = path.isNotEmpty() && event.key == backward
        if (event.type == KeyEventType.KeyDown) {
            opens?.let(enter)
            if (closes) goBack()
        }
        opens != null || closes
    }
    DropdownMenuPopup(
        open,
        onDismissRequest,
        modifier
            .widthIn(min = 192.dp * metrics.densityScale, max = 384.dp)
            .heightIn(max = minOf(entry * 12, LocalWindowInfo.current.containerDpSize.height - 32.dp))
            .semantics { paneTitle = label }
            .then(levels)
            .then(keys.menu),
        position,
    ) {
        CofobTheme.style.renderers.MenuItems(groups, size, { with(keys) { Modifier.entry(entries.indexOf(it)) } }) { item ->
            when {
                item.id == BACK -> goBack()
                item.submenu.isNotEmpty() -> enter(item)
                else -> {
                    onSelect(item)
                    if (!item.keepOpen) onDismissRequest()
                }
            }
        }
    }
}

private fun menuItems(entries: List<CfMenuEntry>): List<CfMenuItem> = menuGroups(entries).flatMap { it.items }

private const val BACK = "cf-back"

@Composable
internal fun CofobMenuItems(
    groups: List<CfMenuGroup>,
    size: CfSize,
    entry: (CfMenuItem) -> Modifier,
    onClick: (CfMenuItem) -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Surface(
        shape = RoundedCornerShape(metrics.radiusLg),
        color = colors.surfaceRaised,
        contentColor = colors.text,
        shadowElevation = 8.dp,
        border = BorderStroke(1.dp, colors.border),
    ) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(metrics.space2)) {
            groups.forEachIndexed { index, group ->
                if (index > 0) HorizontalDivider(Modifier.padding(vertical = metrics.space1), color = colors.border)
                group.label?.let { MenuLabel(it, Modifier.padding(horizontal = menuPadding(size))) }
                group.items.forEach { key(it.id) { CofobMenuItem(it, size, entry(it)) { onClick(it) } } }
            }
        }
    }
}

@Composable
private fun MenuLabel(text: String, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    Text(
        text,
        modifier.semantics { heading() }.padding(vertical = metrics.space1),
        color = CofobTheme.colors.textMuted,
        style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightSemibold),
    )
}

@Composable
private fun menuPadding(size: CfSize): Dp = when (size) {
    CfSize.Sm -> CofobTheme.metrics.space2
    CfSize.Md -> CofobTheme.metrics.space3
    CfSize.Lg -> CofobTheme.metrics.space4
}

@Composable
private fun CofobMenuItem(item: CfMenuItem, size: CfSize, modifier: Modifier, onClick: () -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val focused by interactionSource.collectIsFocusedAsState()
    val highlighted = interactionSource.isHighlighted() || focused
    val container = if (item.destructive) colors.dangerSurface else colors.accentSoft
    val content = when {
        item.destructive -> colors.danger
        highlighted -> colors.accent
        else -> colors.text
    }
    Row(
        modifier
            .fillMaxWidth()
            .alpha(if (item.enabled) 1f else 0.55f)
            .background(if (highlighted) container else Color.Transparent, RoundedCornerShape(metrics.radiusSm))
            .menuItemClick(item, interactionSource, onClick)
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(horizontal = menuPadding(size)),
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(
            LocalContentColor provides content,
            LocalTextStyle provides cfTextStyle(controlFontSize(size)),
        ) {
            if (item.type != CfMenuItemType.Action) MenuCheck(item)
            item.icon?.let { TextSizedIcon(it) }
            Text(item.label, Modifier.weight(1f))
            MenuItemEnd(item, if (highlighted) content else colors.textMuted)
        }
    }
}

private fun Modifier.menuItemClick(
    item: CfMenuItem,
    interactionSource: MutableInteractionSource,
    onClick: () -> Unit,
): Modifier = when (item.type) {
    CfMenuItemType.Action -> clickable(interactionSource, null, item.enabled, role = Role.Button, onClick = onClick)
    CfMenuItemType.Checkbox ->
        toggleable(item.checked, interactionSource, null, item.enabled, Role.Checkbox) { onClick() }
    CfMenuItemType.Radio -> selectable(item.checked, interactionSource, null, item.enabled, Role.RadioButton, onClick)
}

/** The mark of a checkbox or a radio item. Without the mark, its space stays. */
@Composable
private fun MenuCheck(item: CfMenuItem) {
    TextSizedIcon {
        when {
            !item.checked -> Unit
            item.type == CfMenuItemType.Checkbox -> Icon(CfIcons.Check, contentDescription = null)
            else -> {
                val color = LocalContentColor.current
                Spacer(Modifier.drawBehind { drawCircle(color, 4.dp.toPx()) })
            }
        }
    }
}

/** The shortcut and the arrow of a submenu. */
@Composable
private fun MenuItemEnd(item: CfMenuItem, color: Color) {
    val metrics = CofobTheme.metrics
    item.shortcut?.let {
        val text = formatShortcut(it)
        Text(text, Modifier.padding(start = metrics.space4), color, style = cfTextStyle(metrics.fontSm.small))
    }
    if (item.submenu.isNotEmpty()) TextSizedIcon { Icon(CfIcons.ChevronRight, contentDescription = null, tint = color) }
}

@Composable
internal fun SystemMenuItems(
    groups: List<CfMenuGroup>,
    size: CfSize,
    entry: (CfMenuItem) -> Modifier,
    onClick: (CfMenuItem) -> Unit,
) {
    val colors = CofobTheme.colors
    Column(
        Modifier.verticalScroll(rememberScrollState()),
        Arrangement.spacedBy(MenuDefaults.GroupSpacing),
    ) {
        groups.forEachIndexed { groupIndex, group ->
            DropdownMenuGroup(MenuDefaults.groupShape(groupIndex, groups.size), containerColor = colors.surfaceRaised) {
                group.label?.let { MenuDefaults.DropdownMenuGroupLabel { Text(it, Modifier.semantics { heading() }) } }
                group.items.forEachIndexed { index, item ->
                    key(item.id) {
                        SystemMenuItem(item, MenuDefaults.itemShape(index, group.items.size), size, entry(item), onClick)
                    }
                }
            }
        }
    }
}

@Composable
private fun SystemMenuItem(
    item: CfMenuItem,
    shapes: MenuItemShapes,
    size: CfSize,
    modifier: Modifier,
    onClick: (CfMenuItem) -> Unit,
) {
    val colors = CofobTheme.colors
    val text: @Composable () -> Unit = { Text(item.label, style = cfTextStyle(controlFontSize(size))) }
    val end: (@Composable () -> Unit)? =
        if (item.shortcut == null && item.submenu.isEmpty()) null else ({ MenuItemEnd(item, colors.textMuted) })
    val check: @Composable () -> Unit = { Icon(CfIcons.Check, contentDescription = null, Modifier.size(20.dp)) }
    when (item.type) {
        CfMenuItemType.Action -> DropdownMenuItem(
            onClick = { onClick(item) },
            text = text,
            shape = shapes.shape,
            modifier = modifier,
            leadingIcon = item.icon?.let { icon -> { IconBox(20.dp, icon) } },
            trailingContent = end,
            enabled = item.enabled,
            colors = if (item.destructive) {
                MenuDefaults.itemColors(textColor = colors.danger, leadingIconColor = colors.danger)
            } else {
                MenuDefaults.itemColors()
            },
        )
        CfMenuItemType.Checkbox -> CheckableDropdownMenuItem(
            checked = item.checked,
            onCheckedChange = { onClick(item) },
            text = text,
            shapes = shapes,
            modifier = modifier.semantics { toggleableState = ToggleableState(item.checked) },
            checkedLeadingIcon = check,
            trailingContent = end,
            enabled = item.enabled,
        )
        CfMenuItemType.Radio -> SelectableDropdownMenuItem(
            selected = item.checked,
            onClick = { onClick(item) },
            text = text,
            shapes = shapes,
            modifier = modifier,
            selectedLeadingIcon = check,
            trailingContent = end,
            enabled = item.enabled,
        )
    }
}
