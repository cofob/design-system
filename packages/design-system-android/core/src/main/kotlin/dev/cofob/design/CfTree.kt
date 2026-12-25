package dev.cofob.design

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlinx.coroutines.delay

/** The selected and the open items of a [CfTree], by ID. */
@Stable
public class CfTreeState(selected: Set<String> = emptySet(), expanded: Set<String> = emptySet()) {
    public var selected: Set<String> by mutableStateOf(selected)
    public var expanded: Set<String> by mutableStateOf(expanded)

    /** The item that shows a text field for its name. */
    public var renaming: String? by mutableStateOf(null)
}

/** A [CfTreeState] that survives a rotation of the device. */
@Composable
public fun rememberCfTreeState(
    initiallySelected: Set<String> = emptySet(),
    initiallyExpanded: Set<String> = emptySet(),
): CfTreeState = rememberSaveable(saver = TreeSaver) { CfTreeState(initiallySelected, initiallyExpanded) }

private val TreeSaver = listSaver<CfTreeState, List<String>>(
    save = { listOf(it.selected.toList(), it.expanded.toList()) },
    restore = { (selected, expanded) -> CfTreeState(selected.toSet(), expanded.toSet()) },
)

/**
 * Items inside other items, for example files and folders. It draws only the visible rows.
 *
 * With [onMove], people move items with a long press and a drag, with Alt and an arrow key, and with the actions of a
 * screen reader.
 *
 * @param label name of the tree for screen readers.
 * @param multiple several items can be selected.
 * @param onOpen gets the item after a double tap or Enter.
 * @param onItemContextMenu gets the item after a long press, and the place in the tree.
 * @param onRename lets people change a name with a double tap, F2, or [CfTreeState.renaming].
 * @param onMove changes the items, for example with [moveTreeItems].
 * @param canMove false for a place that does not accept the items.
 */
@Composable
public fun CfTree(
    items: List<CfTreeItem>,
    label: String,
    modifier: Modifier = Modifier,
    state: CfTreeState = rememberCfTreeState(),
    multiple: Boolean = false,
    onOpen: ((String) -> Unit)? = null,
    onItemContextMenu: ((String, Offset) -> Unit)? = null,
    onRename: ((id: String, label: String) -> Unit)? = null,
    renameLabel: String = stringResource(R.string.cf_rename_label),
    onMove: ((CfTreeMove) -> Unit)? = null,
    canMove: (CfTreeMove) -> Boolean = { true },
    listState: LazyListState = rememberLazyListState(),
) {
    val rows = remember(items, state.expanded) { treeRows(items, state.expanded) }
    val focus = remember(state) { mutableStateMapOf<String, FocusRequester>() }
    val haptic = LocalHapticFeedback.current
    val tree = TreeParts(items, rows, state, multiple, onOpen, onRename, renameLabel, onMove, canMove, focus)
    val current by rememberUpdatedState(tree)
    val currentContextMenu by rememberUpdatedState(onItemContextMenu)
    val drag = remember(listState) { TreeDrag(listState) { current } }
    var pressed by remember { mutableStateOf(Offset.Zero) }
    DragScroll(drag, listState)
    BarLayout(
        modifier.then(
            if (onMove == null && onItemContextMenu == null) {
                Modifier
            } else {
                Modifier.onLongPress(
                    onRelease = {
                        val id = drag.id
                        if (id != null && !drag.moved) currentContextMenu?.invoke(id, Offset(pressed.x, drag.position))
                        drag.drop()
                    },
                    onMove = { drag.moveTo(it.y) },
                ) { position ->
                    drag.rowAt(position.y)?.item?.let {
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        if (current.onMove == null) {
                            currentContextMenu?.invoke(it.id, position)
                        } else {
                            pressed = position
                            drag.start(it.id, position.y)
                        }
                    }
                }
            },
        ),
        fill = false,
    ) {
        LazyColumn(
            Modifier
                .fillMaxWidth()
                .semantics {
                    contentDescription = label
                    collectionInfo = CollectionInfo(rows.size, 1)
                }
                .then(if (multiple) Modifier else Modifier.selectableGroup()),
            listState,
        ) {
            itemsIndexed(rows, { _, row -> row.item.id }) { index, row ->
                TreeRowContent(tree, row, index, drag.target?.takeIf { it.target == row.item.id }?.place)
            }
        }
    }
}

private class TreeParts(
    val items: List<CfTreeItem>,
    val rows: List<TreeRow>,
    val state: CfTreeState,
    val multiple: Boolean,
    val onOpen: ((String) -> Unit)?,
    val onRename: ((String, String) -> Unit)?,
    val renameLabel: String,
    val onMove: ((CfTreeMove) -> Unit)?,
    val canMove: (CfTreeMove) -> Boolean,
    val focus: MutableMap<String, FocusRequester>,
) {
    fun toggle(id: String, open: Boolean = id !in state.expanded) {
        state.expanded = if (open) state.expanded + id else state.expanded - id
    }

    fun select(id: String) {
        state.selected = when {
            !multiple -> setOf(id)
            id in state.selected -> state.selected - id
            else -> state.selected + id
        }
    }

    /** All selected items move together. */
    fun movedIds(id: String): List<String> =
        if (id in state.selected) topIds(items, state.selected) else listOf(id)

    fun isAllowed(move: CfTreeMove) = isMoveInTree(items, move) && canMove(move)

    fun move(id: String, direction: CfTreeDirection): Boolean {
        val move = findTreeMove(items, movedIds(id), direction)?.takeIf { isAllowed(it) } ?: return false
        move(move)
        return true
    }

    fun move(move: CfTreeMove) {
        onMove?.invoke(move)
        // The moved items stay visible.
        if (move.place == CfTreePlace.Inside) toggle(move.target, open = true)
    }
}

/** A drag of items. The positions are in the pixels of the list. */
private class TreeDrag(private val list: LazyListState, private val tree: () -> TreeParts) {
    var id by mutableStateOf<String?>(null)
        private set
    var target by mutableStateOf<CfTreeMove?>(null)
        private set
    var position = 0f
        private set
    var moved = false
        private set

    private fun infoAt(y: Float) = list.layoutInfo.visibleItemsInfo.find { y >= it.offset && y < it.offset + it.size }

    fun rowAt(y: Float): TreeRow? = infoAt(y)?.let { tree().rows.getOrNull(it.index) }

    fun start(id: String, y: Float) {
        val tree = tree()
        if (tree.state.renaming != null || findPath(tree.items, id).lastOrNull()?.enabled != true) return
        this.id = id
        position = y
        moved = false
        if (id !in tree.state.selected) tree.state.selected = setOf(id)
    }

    fun moveTo(y: Float) {
        if (id == null) return
        position = y
        moved = true
        update()
    }

    /** The first allowed place at the height of the finger. */
    fun update() {
        val dragged = id ?: return
        val info = infoAt(position)
        val row = rowAt(position)
        if (info == null || row == null) {
            target = null
            return
        }
        val share = (position - info.offset) / info.size
        // Below an open item is its first child and not the next item.
        val nearest = when {
            share < 0.5f -> CfTreePlace.Before
            row.expanded == true -> CfTreePlace.Inside
            else -> CfTreePlace.After
        }
        val places = if (share < 0.3f || share > 0.7f) {
            listOf(nearest, CfTreePlace.Inside)
        } else {
            listOf(CfTreePlace.Inside, nearest)
        }
        val tree = tree()
        val ids = tree.movedIds(dragged)
        target = places.map { CfTreeMove(ids, row.item.id, it) }.find { tree.isAllowed(it) }
    }

    /** A closed item opens when the finger stays on it. */
    fun openTarget() {
        val move = target ?: return
        val children = findPath(tree().items, move.target).lastOrNull()?.children
        if (move.place == CfTreePlace.Inside && children != null) tree().toggle(move.target, open = true)
    }

    fun drop() {
        val move = target.takeIf { moved }
        cancel()
        move?.let { tree().move(it) }
    }

    fun cancel() {
        id = null
        target = null
    }
}

/** Scrolls while the finger is at an edge, and opens an item under the finger. */
@Composable
private fun DragScroll(drag: TreeDrag, list: LazyListState) {
    if (drag.id == null) return
    val edge = with(LocalDensity.current) { 48.dp.toPx() }
    LaunchedEffect(drag, list) {
        while (true) {
            withFrameNanos {}
            val end = list.layoutInfo.viewportEndOffset
            val speed = when {
                !drag.moved -> 0f
                drag.position < edge -> drag.position - edge
                drag.position > end - edge -> drag.position - (end - edge)
                else -> 0f
            }
            if (speed != 0f && list.scrollBy(speed.coerceIn(-edge, edge) / 6) != 0f) drag.update()
        }
    }
    LaunchedEffect(drag.target) {
        delay(700)
        drag.openTarget()
    }
}

@Composable
private fun TreeRowContent(tree: TreeParts, row: TreeRow, index: Int, drop: CfTreePlace?) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val item = row.item
    val state = tree.state
    val selected = item.id in state.selected
    val interactionSource = remember { MutableInteractionSource() }
    val requester = remember { FocusRequester() }
    DisposableEffect(tree.focus, item.id) {
        tree.focus[item.id] = requester
        onDispose { tree.focus.remove(item.id, requester) }
    }
    var refocus by remember { mutableStateOf(false) }
    LaunchedEffect(refocus) {
        if (refocus) requester.requestFocus()
        refocus = false
    }
    val background = when {
        selected -> colors.accentSoft
        interactionSource.isHighlighted() -> colors.surfaceMuted
        else -> Color.Transparent
    }
    val content = when {
        selected -> colors.accent
        item.muted -> colors.textSubtle
        else -> colors.text
    }
    val indent = metrics.space5 * row.level
    val expandText = stringResource(R.string.cf_expand)
    val collapseText = stringResource(R.string.cf_collapse)
    val moves = if (tree.onMove == null) {
        emptyList()
    } else {
        listOf(
            CustomAccessibilityAction(stringResource(R.string.cf_move_up)) { tree.move(item.id, CfTreeDirection.Up) },
            CustomAccessibilityAction(stringResource(R.string.cf_move_down)) { tree.move(item.id, CfTreeDirection.Down) },
            CustomAccessibilityAction(stringResource(R.string.cf_move_in)) { tree.move(item.id, CfTreeDirection.In) },
            CustomAccessibilityAction(stringResource(R.string.cf_move_out)) { tree.move(item.id, CfTreeDirection.Out) },
        )
    }
    val rename = tree.onRename?.let { { state.renaming = item.id } }
    val open = rename ?: tree.onOpen?.let { { it(item.id) } }
    val renameText = stringResource(R.string.cf_rename)
    Row(
        Modifier
            .fillMaxWidth()
            .focusRing(interactionSource, metrics.radiusSm)
            .background(background, RoundedCornerShape(metrics.radiusSm))
            .dropMark(drop, indent)
            .onPreviewKeyEvent { event ->
                state.renaming == null && event.type == KeyEventType.KeyDown && tree.onKey(row, event)
            }
            .focusRequester(requester)
            .combinedClickable(
                interactionSource = interactionSource,
                indication = clickIndication(),
                enabled = item.enabled && state.renaming != item.id,
                onDoubleClick = open,
                onClick = { tree.select(item.id) },
            )
            .semantics {
                this.selected = selected
                collectionItemInfo = CollectionItemInfo(index, 1, 0, 1)
                when (row.expanded) {
                    true -> collapse(collapseText) {
                        tree.toggle(item.id, open = false)
                        true
                    }
                    false -> expand(expandText) {
                        tree.toggle(item.id, open = true)
                        true
                    }
                    null -> Unit
                }
                val renames = listOfNotNull(
                    rename?.let {
                        CustomAccessibilityAction(renameText) {
                            it()
                            true
                        }
                    },
                )
                if (item.enabled) customActions = renames + moves
            }
            .heightIn(min = maxOf(metrics.rowHeightMd, LocalMinimumInteractiveComponentSize.current))
            .padding(start = indent, end = metrics.space1),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(LocalContentColor provides content) {
            TreeToggle(row.expanded, selected) { tree.toggle(item.id) }
            Row(
                Modifier.weight(1f).alpha(if (item.enabled) 1f else 0.55f),
                Arrangement.spacedBy(metrics.space2),
                Alignment.CenterVertically,
            ) {
                item.icon?.let { IconBox(metrics.icon4, it) }
                if (state.renaming == item.id) {
                    NameField(item.label, tree.renameLabel) { name, byKey ->
                        state.renaming = null
                        refocus = byKey
                        val text = name?.trim()
                        if (!text.isNullOrEmpty() && text != item.label) tree.onRename?.invoke(item.id, text)
                    }
                } else {
                    Text(
                        item.label,
                        fontWeight = if (selected) CfConstants.fontWeightSemibold else null,
                        overflow = TextOverflow.Ellipsis,
                        maxLines = 1,
                    )
                }
            }
            item.actions.forEach {
                CfIconButton(it.onClick, it.label, variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Xs, content = it.icon)
            }
        }
    }
}

/** The arrow of an item with children. Screen readers use the actions of the row. */
@Composable
private fun TreeToggle(expanded: Boolean?, selected: Boolean, onClick: () -> Unit) {
    val metrics = CofobTheme.metrics
    val box = Modifier.width(metrics.space1 + metrics.icon5)
    if (expanded == null) {
        Spacer(box)
        return
    }
    val rotation by animateFloatAsState(if (expanded) 90f else 0f, tween(CfConstants.durationFast), label = "arrow")
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val height = maxOf(metrics.rowHeightMd, LocalMinimumInteractiveComponentSize.current)
    Box(
        box.height(height).pointerInput(Unit) { detectTapGestures { onClick() } }.clearAndSetSemantics {},
        Alignment.Center,
    ) {
        Icon(
            CfIcons.ChevronRight,
            contentDescription = null,
            Modifier.size(metrics.icon4).rotate(if (rtl) -rotation else rotation),
            if (selected) LocalContentColor.current else CofobTheme.colors.textMuted,
        )
    }
}

/** The keys of a file manager: right opens, left closes or goes to the parent, F2 renames, Alt moves. */
private fun TreeParts.onKey(row: TreeRow, event: KeyEvent): Boolean {
    val id = row.item.id
    if (event.isAltPressed) {
        val direction = when (event.key) {
            Key.DirectionUp -> CfTreeDirection.Up
            Key.DirectionDown -> CfTreeDirection.Down
            Key.DirectionRight -> CfTreeDirection.In
            Key.DirectionLeft -> CfTreeDirection.Out
            else -> return false
        }
        if (onMove != null && row.item.enabled) move(id, direction)
        return onMove != null
    }
    when (event.key) {
        Key.DirectionRight -> when (row.expanded) {
            false -> toggle(id, open = true)
            true -> focusOn(rows.find { it.parent == id }?.item?.id)
            null -> Unit
        }
        Key.DirectionLeft -> if (row.expanded == true) toggle(id, open = false) else focusOn(row.parent)
        Key.F2 -> if (onRename != null && row.item.enabled) state.renaming = id else return false
        Key.Enter, Key.NumPadEnter -> if (onOpen != null && row.item.enabled) onOpen(id) else return false
        else -> return false
    }
    return true
}

private fun TreeParts.focusOn(id: String?) {
    focus[id ?: return]?.requestFocus()
}

/** Shows the place where the dragged items go. */
@Composable
private fun Modifier.dropMark(place: CfTreePlace?, indent: Dp): Modifier {
    if (place == null) return this
    val color = CofobTheme.colors.focus
    val radius = CofobTheme.metrics.radiusSm
    return drawWithContent {
        drawContent()
        val line = 2.dp.toPx()
        if (place == CfTreePlace.Inside) {
            val area = Size(size.width - line, size.height - line)
            drawRoundRect(color, Offset(line / 2, line / 2), area, CornerRadius(radius.toPx()), Stroke(line))
        } else {
            val start = indent.toPx()
            val left = if (layoutDirection == LayoutDirection.Rtl) 0f else start
            val top = if (place == CfTreePlace.Before) 0f else size.height - line
            drawRect(color, Offset(left, top), Size(size.width - start, line))
        }
    }
}

/** Gives the name to [onEnd] after Enter or when the focus goes away, and null after Escape or Back. */
@Composable
private fun NameField(name: String, label: String, onEnd: (name: String?, byKey: Boolean) -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val field = rememberTextFieldState(name, TextRange(0, name.length))
    val requester = remember { FocusRequester() }
    val end by rememberUpdatedState(onEnd)
    var focused by remember { mutableStateOf(false) }
    var done by remember { mutableStateOf(false) }
    val finish = { value: String?, byKey: Boolean ->
        if (!done) {
            done = true
            end(value, byKey)
        }
    }
    LaunchedEffect(Unit) { requester.requestFocus() }
    BasicTextField(
        field,
        Modifier
            .fillMaxWidth()
            .focusRequester(requester)
            .onFocusChanged {
                if (focused && !it.isFocused) finish(field.text.toString(), false)
                focused = it.isFocused
            }
            .onPreviewKeyEvent {
                val cancels = it.key == Key.Escape || it.key == Key.Back
                if (cancels && it.type == KeyEventType.KeyDown) finish(null, true)
                cancels
            }
            .semantics { contentDescription = label }
            .background(colors.surfaceRaised, RoundedCornerShape(metrics.radiusXs))
            .border(2.dp, colors.focus, RoundedCornerShape(metrics.radiusXs))
            .padding(metrics.space1 + 1.dp, metrics.space1),
        textStyle = LocalTextStyle.current.copy(color = colors.text),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
        onKeyboardAction = { finish(field.text.toString(), true) },
        lineLimits = TextFieldLineLimits.SingleLine,
        cursorBrush = SolidColor(colors.accent),
    )
}
