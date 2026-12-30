package dev.cofob.design

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.lerp
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.AwaitPointerEventScope
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerInputChange
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.changedToUpIgnoreConsumed
import androidx.compose.ui.input.pointer.isPrimaryPressed
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.toSize
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/** A column on the screen. */
internal class ColumnPlace(val id: String, val list: LazyListState) {
    var column: LayoutCoordinates? = null
    var cards: LayoutCoordinates? = null
    var handle: LayoutCoordinates? = null
    var header: (@Composable (CfBoardColumn) -> Unit)? = null
    var surfaceAlpha = 1f
}

/** The picture of a card or a column over the board. */
@Stable
internal class Lifted(val id: String, val isColumn: Boolean, start: Offset, val size: IntSize, lift: Float) {
    /** The place while the pointer holds it, and then the start of its flight. */
    var start by mutableStateOf(start)
    val lift = Animatable(lift)
    val flight = Animatable(0f)
    val alpha = Animatable(1f)

    /** The last known place where the flight ends. */
    var end = start
}

/** The order of the columns and cards. */
private fun order(columns: List<CfBoardColumn>) = columns.map { column -> column.id to column.items.map { it.id } }

private fun columnsOfItems(columns: List<CfBoardColumn>) = buildMap {
    columns.forEach { column -> column.items.forEach { put(it.id, column.id) } }
}

@Stable
internal class BoardAreaState(private val scope: CoroutineScope, columns: List<CfBoardColumn>) {
    lateinit var haptic: HapticFeedback
    lateinit var density: Density
    var motion = CfMotion(true)
    var labels by mutableStateOf<CfBoardLabels?>(null)
    var onMove: (CfBoardMove) -> Unit = {}
    var onMoveColumn: ((CfBoardColumnMove) -> Unit)? = null

    var root: LayoutCoordinates? = null
    var row: LazyListState? = null
    var rowPlace: LayoutCoordinates? = null
    val places = mutableMapOf<String, ColumnPlace>()
    private val cards = mutableMapOf<String, Pair<Any, LayoutCoordinates>>()

    private var source by mutableStateOf(columns)

    /** The place below the pointer. */
    private var target by mutableStateOf<Move?>(null)

    /** A change that the app got but does not show yet. */
    var waiting by mutableStateOf<Move?>(null)
        private set
    val columns by derivedStateOf { (target ?: waiting)?.applyTo(source) ?: source }

    val lifted = mutableStateListOf<Lifted>()
    private var held by mutableStateOf<Lifted?>(null)
    private var pointer by mutableStateOf(Offset.Zero)
    private var grip = Offset.Zero
    private var origin = Offset.Zero
    private var traveled = 0f
    val isDragging: Boolean get() = held != null
    val drag by derivedStateOf {
        val card = held?.takeUnless { it.isColumn }?.id ?: return@derivedStateOf null
        val from = columnsOfItems(source)[card] ?: return@derivedStateOf null
        CfBoardDrag(card, from, columnsOfItems(this.columns)[card] ?: from)
    }

    /** The card with an open menu. */
    var menu by mutableStateOf<String?>(null)

    /** The card that gets the focus in its new column. */
    var refocus by mutableStateOf<String?>(null)
    var message by mutableStateOf("")

    sealed interface Move {
        fun applyTo(columns: List<CfBoardColumn>): List<CfBoardColumn>
    }

    private data class ItemMove(val move: CfBoardMove) : Move {
        override fun applyTo(columns: List<CfBoardColumn>) = cfMoveBoardItems(columns, move)
    }

    private data class ColumnMove(val move: CfBoardColumnMove) : Move {
        override fun applyTo(columns: List<CfBoardColumn>) = cfMoveBoardColumns(columns, move)
    }

    /** Takes new data of the app. A card in another column flies there. */
    fun update(new: List<CfBoardColumn>) {
        if (new === source) return
        val before = columnsOfItems(columns)
        source = new
        if (waiting?.let { order(it.applyTo(new)) == order(new) } == true) waiting = null
        if (!motion.enabled) return
        columnsOfItems(columns).forEach { (id, column) ->
            if (before[id] == null || before[id] == column || isLifted(id)) return@forEach
            val bounds = bounds(cards[id]?.second) ?: return@forEach
            fly(Lifted(id, false, bounds.topLeft, bounds.size.run { IntSize(width.toInt(), height.toInt()) }, 0f))
        }
    }

    /** The app can refuse a move, and then the board shows the old place again. */
    suspend fun forgetWaiting() {
        if (waiting == null) return
        delay(WAIT)
        waiting = null
    }

    fun place(id: String, owner: Any, coordinates: LayoutCoordinates) {
        cards[id] = owner to coordinates
    }

    /** The card can be in another column already. */
    fun forget(id: String, owner: Any) {
        if (cards[id]?.first === owner) cards -= id
    }

    /** A card and a column can have the same ID. */
    fun isLifted(id: String, isColumn: Boolean = false) = lifted.any { it.id == id && it.isColumn == isColumn }

    fun isElsewhere(id: String, column: String) = columns.any { it.id != column && it.items.any { item -> item.id == id } }

    private fun bounds(coordinates: LayoutCoordinates?): Rect? {
        val root = root?.takeIf { it.isAttached } ?: return null
        val place = coordinates?.takeIf { it.isAttached } ?: return null
        return Rect(root.localPositionOf(place, Offset.Zero), place.size.toSize())
    }

    /** The card or the column at a position. */
    fun pick(position: Offset): Lifted? {
        if (held != null) return null
        // A part of a card can be behind the header of its column.
        val place = places.values.find { bounds(it.column)?.contains(position) == true } ?: return null
        if (onMoveColumn != null && bounds(place.handle)?.contains(position) == true) return picture(place.id, true, place.column)
        if (bounds(place.cards)?.contains(position) != true) return null
        val items = columns.find { it.id == place.id }?.items.orEmpty()
        val item = items.find { bounds(cards[it.id]?.second)?.contains(position) == true } ?: return null
        return picture(item.id, false, cards[item.id]?.second)
    }

    private fun picture(id: String, isColumn: Boolean, place: LayoutCoordinates?): Lifted? {
        val bounds = bounds(place) ?: return null
        return Lifted(id, isColumn, bounds.topLeft, IntSize(bounds.width.toInt(), bounds.height.toInt()), 0f)
    }

    fun lift(picture: Lifted, position: Offset) {
        lifted.removeAll { it.id == picture.id && it.isColumn == picture.isColumn }
        lifted += picture
        held = picture
        pointer = position
        grip = position - picture.start
        origin = position
        traveled = 0f
        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
        scope.launch { picture.lift.animateTo(1f, motion.spatialFast()) }
    }

    fun moveTo(position: Offset) {
        val picture = held ?: return
        traveled = maxOf(traveled, (position - origin).getDistance())
        pointer = position
        picture.start = position - grip
        retarget(picture)
    }

    private fun retarget(picture: Lifted) {
        val next = if (picture.isColumn) columnTarget(picture.id) else itemTarget(picture.id)
        if (next == null || next == target || order(next.applyTo(source)) == order(columns)) return
        keepScroll()
        target = next
        haptic.performHapticFeedback(HapticFeedbackType.SegmentTick)
    }

    /** A list follows its first card, also if a person moves this card away. This keeps its position. */
    private fun keepScroll() {
        places.values.forEach { it.list.requestScrollToItem(it.list.firstVisibleItemIndex, it.list.firstVisibleItemScrollOffset) }
        row?.let { it.requestScrollToItem(it.firstVisibleItemIndex, it.firstVisibleItemScrollOffset) }
    }

    private fun itemTarget(id: String): Move? {
        val place = places.values.find { bounds(it.column)?.let { box -> pointer.x in box.left..box.right } == true } ?: return null
        val items = columns.find { it.id == place.id }?.items?.map { it.id } ?: return null
        val top = bounds(place.cards)?.top ?: return null
        return ItemMove(CfBoardMove(id, place.id, firstAfter(place.list, items, id, pointer.y - top)))
    }

    private fun columnTarget(id: String): Move? {
        val list = row ?: return null
        val left = bounds(rowPlace)?.left ?: return null
        return ColumnMove(CfBoardColumnMove(id, firstAfter(list, columns.map { it.id }, id, pointer.x - left)))
    }

    /** The first other item whose center is after a position. The places are the ones after all running animations. */
    private fun firstAfter(list: LazyListState, ids: List<String>, moved: String, position: Float): String? {
        val info = list.layoutInfo
        val at = position + info.viewportStartOffset
        val visible = info.visibleItemsInfo.filter { it.key != moved && it.key in ids }
        visible.find { it.offset + it.size / 2 > at }?.let { return it.key as String }
        val last = ids.indexOf(visible.lastOrNull()?.key)
        return ids.drop(last + 1).find { it != moved }
    }

    fun drop(commit: Boolean) {
        val picture = held ?: return
        val move = target.takeIf { commit }
        held = null
        if (move != null && order(move.applyTo(source)) != order(source)) {
            waiting = move
            target = null
            send(move)
        } else {
            keepScroll()
            target = null
            if (commit && !picture.isColumn && traveled < with(density) { HOLD.toPx() }) {
                menu = picture.id
            }
        }
        haptic.performHapticFeedback(HapticFeedbackType.GestureEnd)
        fly(picture)
    }

    private fun send(move: Move) = when (move) {
        is ItemMove -> {
            announce(move.move)
            onMove(move.move)
        }
        is ColumnMove -> onMoveColumn?.invoke(move.move) ?: Unit
    }

    /** A move with the keyboard or a screen reader. */
    fun move(move: CfBoardMove?) {
        if (move == null) return
        refocus = move.id
        announce(move)
        onMove(move)
    }

    private fun announce(move: CfBoardMove) {
        val after = cfMoveBoardItems(source, move).find { it.id == move.column } ?: return
        val index = after.items.indexOfFirst { it.id == move.id }
        message = labels?.moved?.invoke(after.items.getOrNull(index)?.label ?: return, after.label, index + 1, after.items.size).orEmpty()
    }

    private fun fly(picture: Lifted) {
        if (picture !in lifted) lifted += picture
        picture.end = picture.start
        scope.launch {
            // The place exists after the next layout.
            repeat(2) { withFrameNanos {} }
            val place = if (picture.isColumn) places[picture.id]?.column else cards[picture.id]?.second
            coroutineScope {
                launch { picture.lift.animateTo(0f, motion.spatial()) }
                // The place is not on the screen.
                if (bounds(place) == null) picture.alpha.animateTo(0f, motion.effects())
                else picture.flight.animateTo(1f, motion.spatialLarge())
            }
            lifted -= picture
        }
    }

    fun pictureOffset(picture: Lifted): Offset {
        val progress = picture.flight.value
        if (progress == 0f) return picture.start
        val place = if (picture.isColumn) places[picture.id]?.column else cards[picture.id]?.second
        bounds(place)?.let { picture.end = it.topLeft }
        return lerp(picture.start, picture.end, progress)
    }

    /** Scrolls the lists below the pointer while it is near their edges. */
    suspend fun scrollAtEdges() {
        var last = 0L
        while (true) {
            val picture = held ?: return
            val place = places.values.find { bounds(it.column)?.let { box -> pointer.x in box.left..box.right } == true }
            val cards = if (picture.isColumn) null else bounds(place?.cards)
            val columns = bounds(rowPlace)?.takeIf { it.contains(pointer) }
            val down = cards?.let { speed(it.top, it.bottom, pointer.y) } ?: 0f
            val right = columns?.let { speed(it.left, it.right, pointer.x) } ?: 0f
            val before = pointer
            val now = withFrameNanos { it }
            val step = if (last == 0L) 0f else (now - last) / 1e9f * with(density) { SPEED.toPx() }
            last = now
            val scrolled = (place?.list?.dispatchRawDelta(step * down) ?: 0f) + (row?.dispatchRawDelta(step * right) ?: 0f)
            if (scrolled != 0f) {
                retarget(picture)
            } else if (step != 0f || down == 0f && right == 0f) {
                // In the middle and at the end of a list, nothing happens until the pointer moves.
                snapshotFlow { pointer }.first { it != before }
                last = 0
            }
        }
    }

    private fun speed(start: Float, end: Float, at: Float): Float {
        // In a short list, the middle does not scroll.
        val edge = minOf(with(density) { EDGE.toPx() }, (end - start) / 4)
        return when {
            edge <= 0 -> 0f
            at < start + edge -> -((start + edge - at) / edge).coerceAtMost(1f)
            at > end - edge -> ((at - end + edge) / edge).coerceAtMost(1f)
            else -> 0f
        }
    }

    private companion object {
        const val WAIT = 3000L
        val EDGE = 56.dp
        val SPEED = 620.dp
        val HOLD = 6.dp
    }
}

/** A finger must rest first, because a quick move scrolls. A mouse only needs a drag. */
internal fun Modifier.boardDrag(state: BoardAreaState): Modifier = pointerInput(state) {
    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false, PointerEventPass.Initial)
        val mouse = down.type == PointerType.Mouse
        if (mouse && !currentEvent.buttons.isPrimaryPressed) return@awaitEachGesture
        val picture = state.pick(down.position) ?: return@awaitEachGesture
        val start = if (mouse) awaitDrag(down) else awaitRest(down)
        if (start == null) return@awaitEachGesture
        var commit = false
        state.lift(picture, down.position)
        try {
            state.moveTo(start)
            while (true) {
                val event = awaitPointerEvent(PointerEventPass.Initial)
                val change = event.changes.find { it.id == down.id } ?: break
                // If the system takes the gesture, Compose sends an event that is consumed already.
                if (change.isConsumed) break
                event.changes.forEach { it.consume() }
                state.moveTo(change.position)
                if (change.changedToUpIgnoreConsumed()) {
                    commit = true
                    break
                }
            }
        } finally {
            state.drop(commit)
        }
    }
}

/** The position after a short rest, or null if the finger moved or went up. */
private suspend fun AwaitPointerEventScope.awaitRest(down: PointerInputChange): Offset? {
    var position = down.position
    val ended = withTimeoutOrNull(REST) {
        while (true) {
            val change = awaitPointerEvent(PointerEventPass.Initial).changes.find { it.id == down.id }
            if (change == null || !change.pressed) break
            position = change.position
            if ((position - down.position).getDistance() > viewConfiguration.touchSlop) break
        }
        true
    }
    return position.takeIf { ended == null }
}

private suspend fun AwaitPointerEventScope.awaitDrag(down: PointerInputChange): Offset? {
    while (true) {
        val change = awaitPointerEvent(PointerEventPass.Initial).changes.find { it.id == down.id }
        if (change == null || !change.pressed) return null
        if ((change.position - down.position).getDistance() > MOUSE_SLOP.toPx()) return change.position
    }
}

/** Shorter than the long press of the system, as on the web. */
private const val REST = 280L
private val MOUSE_SLOP = 5.dp
