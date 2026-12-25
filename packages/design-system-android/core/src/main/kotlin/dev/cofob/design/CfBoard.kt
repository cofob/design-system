package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.add
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.relocation.bringIntoView
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.center
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlinx.coroutines.launch

/**
 * Columns with cards. On a narrow screen, the columns are below each other.
 *
 * @param onMove lets a person move the cards: with a long press and a drag, with the button of the card, with Alt and
 * the arrow keys, and with the actions of screen readers. Change [columns] in it, for example with [moveBoardItems].
 * @param empty text of a column without cards.
 */
@Composable
public fun CfBoard(
    columns: List<CfBoardColumn>,
    modifier: Modifier = Modifier,
    onMove: ((CfBoardMove) -> Unit)? = null,
    empty: String? = null,
    headingLevel: Int = 2,
    labels: CfBoardLabels = cfBoardLabels(),
) {
    val haptic = LocalHapticFeedback.current
    val bringIntoView = remember { BringIntoViewRequester() }
    val scope = rememberCoroutineScope()
    val state = remember { BoardState(columns, labels) }
    state.columns = columns
    state.onMove = onMove
    state.labels = labels
    val gesture = if (onMove == null) {
        Modifier
    } else {
        Modifier.onLongPress(
            onRelease = state::drop,
            onMove = { position ->
                state.moveTo(position)
                // A page that scrolls follows the finger.
                scope.launch { bringIntoView.bringIntoView(Rect(position, 96f)) }
            },
        ) { position -> if (state.start(position)) haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
    }
    Box(modifier.fillMaxWidth().bringIntoViewRequester(bringIntoView).onPlaced { state.root = it }.then(gesture)) {
        BoxWithConstraints {
            val space = CofobTheme.metrics.space4
            if (maxWidth >= 640.dp) {
                val width = (maxWidth - space * (columns.size - 1)) / columns.size
                Row(Modifier.horizontalScroll(rememberScrollState()).height(IntrinsicSize.Max), Arrangement.spacedBy(space)) {
                    columns.forEach {
                        BoardColumn(it, state, empty, headingLevel, Modifier.width(maxOf(width, 208.dp)).fillMaxHeight())
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(space)) {
                    columns.forEach { BoardColumn(it, state, empty, headingLevel, Modifier.fillMaxWidth()) }
                }
            }
        }
        if (state.message.isNotEmpty()) {
            Box(
                Modifier.size(1.dp).semantics {
                    liveRegion = LiveRegionMode.Polite
                    contentDescription = state.message
                },
            )
        }
    }
}

/** The places of the cards, and the card that a finger moves. */
private class BoardState(columns: List<CfBoardColumn>, labels: CfBoardLabels) {
    var columns by mutableStateOf(columns)
    var labels by mutableStateOf(labels)
    var onMove by mutableStateOf<((CfBoardMove) -> Unit)?>(null)
    var root: LayoutCoordinates? = null
    val cards = mutableMapOf<String, LayoutCoordinates>()
    val places = mutableMapOf<String, LayoutCoordinates>()

    /** The card whose button gets the focus in its new column. */
    var refocus: String? = null
    var message by mutableStateOf("")
    var dragged by mutableStateOf<String?>(null)
        private set
    var target by mutableStateOf<CfBoardMove?>(null)
        private set

    private fun bounds(coordinates: LayoutCoordinates?): Rect? {
        val root = root?.takeIf { it.isAttached } ?: return null
        return coordinates?.takeIf { it.isAttached }?.let { root.localBoundingBoxOf(it, clipBounds = false) }
    }

    fun start(position: Offset): Boolean {
        dragged = columns.flatMap { it.items }.find { bounds(cards[it.id])?.contains(position) == true }?.id
        return dragged != null
    }

    fun moveTo(position: Offset) {
        val id = dragged ?: return
        val column = columns.find { bounds(places[it.id])?.contains(position) == true }
        val before = column?.items?.find { item -> bounds(cards[item.id])?.let { position.y < it.center.y } == true }
        target = column?.let { CfBoardMove(id, it.id, before?.id) }?.takeUnless(::isSamePlace)
    }

    private fun isSamePlace(move: CfBoardMove): Boolean {
        val column = columns.find { it.id == move.column } ?: return true
        val index = column.items.indexOfFirst { it.id == move.id }
        return index >= 0 && (move.before == move.id || move.before == column.items.getOrNull(index + 1)?.id)
    }

    fun drop() {
        val move = target
        dragged = null
        target = null
        move(move)
    }

    fun move(move: CfBoardMove?) {
        if (move == null) return
        val item = columns.flatMap { it.items }.find { it.id == move.id } ?: return
        val column = moveBoardItems(columns, move).find { it.id == move.column } ?: return
        if (columns.find { it.id == move.column }?.items?.contains(item) == false) refocus = move.id
        onMove?.invoke(move)
        message = labels.moved(item.label, column.label, column.items.indexOfFirst { it.id == move.id } + 1, column.items.size)
    }
}

@Composable
private fun BoardColumn(column: CfBoardColumn, state: BoardState, empty: String?, headingLevel: Int, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusXl)
    val target = state.target?.takeIf { it.column == column.id }
    val outline = if (target != null && column.items.isEmpty()) Modifier.border(2.dp, colors.focus, shape) else Modifier
    Column(
        modifier.onPlaced { state.places[column.id] = it }.clip(shape).background(colors.surface).then(outline).padding(metrics.space3),
    ) {
        Row(
            Modifier.padding(horizontal = metrics.space1).padding(bottom = metrics.space3),
            Arrangement.spacedBy(metrics.space2),
            Alignment.CenterVertically,
        ) {
            CfHeading(column.label, Modifier.weight(1f), headingLevel, CfHeadingSize.Sm)
            Text("${column.items.size}", color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
        }
        Column(verticalArrangement = Arrangement.spacedBy(metrics.space2)) {
            column.items.forEachIndexed { index, item ->
                val line = when {
                    target == null -> null
                    target.before == item.id -> 0f
                    target.before == null && index == column.items.lastIndex -> 1f
                    else -> null
                }
                key(item.id) { BoardCard(item, state, line) }
            }
        }
        if (column.items.isEmpty() && empty != null) {
            Text(empty, Modifier.padding(metrics.space1), colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
        }
    }
}

/** @param line where a moved card goes: 0 is above this card, and 1 is below it. */
@Composable
private fun BoardCard(item: CfBoardItem, state: BoardState, line: Float?) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    val interactionSource = remember { MutableInteractionSource() }
    val space = metrics.space2
    DisposableEffect(item.id) { onDispose { state.cards -= item.id } }
    val actions = if (state.onMove == null) emptyList() else boardActions(state, item.id)
    val click = item.onClick?.let { Modifier.clickable(interactionSource, clickIndication(), onClick = it) } ?: Modifier
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = if (state.onMove == null) 0.dp else LocalMinimumInteractiveComponentSize.current)
            .onPlaced { state.cards[item.id] = it }
            .alpha(if (state.dragged == item.id) 0.5f else 1f)
            .onPreviewKeyEvent { event -> onBoardKey(state, item.id, event) }
            .drawBehind {
                if (line == null) return@drawBehind
                val y = if (line == 0f) -space.toPx() / 2 else size.height + space.toPx() / 2
                drawLine(colors.focus, Offset(0f, y), Offset(size.width, y), 2.dp.toPx())
            }
            .focusRing(interactionSource, metrics.radiusLg)
            .shadows(shadowXs(), shape)
            .clip(shape)
            .background(colors.surfaceRaised)
            .border(1.dp, colors.border, shape)
            .then(click)
            .semantics(mergeDescendants = item.onClick != null) {
                customActions = actions.map { (label, move) ->
                    CustomAccessibilityAction(label) {
                        state.move(move)
                        true
                    }
                }
            }
            .padding(metrics.space3),
        Arrangement.spacedBy(metrics.space1),
    ) {
        Column(Modifier.weight(1f), Arrangement.spacedBy(metrics.space1)) {
            if (item.onClick != null || item.content == null) {
                val weight = if (item.onClick != null) CfConstants.fontWeightMedium else null
                Text(item.label, color = if (item.onClick != null) colors.textStrong else colors.text, fontWeight = weight)
            }
            item.content?.invoke()
        }
        if (state.onMove != null) MoveButton(item, state, actions)
    }
}

@Composable
private fun MoveButton(item: CfBoardItem, state: BoardState, actions: List<Pair<String, CfBoardMove>>) {
    var open by remember { mutableStateOf(false) }
    val requester = remember { FocusRequester() }
    LaunchedEffect(Unit) {
        if (state.refocus == item.id) requester.requestFocus()
        state.refocus = null
    }
    Box(Modifier.outsideTarget(CofobTheme.metrics.controlHeightXs)) {
        val label = state.labels.move(item.label)
        val place = Modifier.focusRequester(requester)
        CfIconButton({ open = true }, label, place, CfButtonVariant.Ghost, size = CfIconButtonSize.Xs) {
            Icon(CfIcons.Grip, contentDescription = null, tint = CofobTheme.colors.textMuted)
        }
        val items = actions.map { (label, _) -> CfMenuItem(label, label) }
        CfDropdownMenu(open, { open = false }, items, { selected ->
            open = false
            state.move(actions.find { it.first == selected.id }?.second)
        })
    }
}

private fun boardActions(state: BoardState, id: String): List<Pair<String, CfBoardMove>> = buildList {
    findBoardMove(state.columns, id, BoardDirection.Up)?.let { add(state.labels.up to it) }
    findBoardMove(state.columns, id, BoardDirection.Down)?.let { add(state.labels.down to it) }
    state.columns.filter { column -> column.items.none { it.id == id } }.forEach {
        add(state.labels.to(it.label) to moveToColumn(id, it))
    }
}

private fun onBoardKey(state: BoardState, id: String, event: KeyEvent): Boolean {
    if (!event.isAltPressed || state.onMove == null) return false
    val direction = when (event.key) {
        Key.DirectionUp -> BoardDirection.Up
        Key.DirectionDown -> BoardDirection.Down
        Key.DirectionLeft -> BoardDirection.Previous
        Key.DirectionRight -> BoardDirection.Next
        else -> return false
    }
    if (event.type == KeyEventType.KeyDown) state.move(findBoardMove(state.columns, id, direction))
    return true
}
