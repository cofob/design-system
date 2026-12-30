package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.ScrollableDefaults
import androidx.compose.foundation.gestures.snapping.SnapPosition
import androidx.compose.foundation.gestures.snapping.rememberSnapFlingBehavior
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.round
import dev.cofob.design.tokens.CfConstants

/**
 * A board that fills the screen. [content] places the columns with [CfBoardAreaScope.Columns] and
 * [CfBoardAreaScope.Column], and people can move a card between all of them.
 *
 * A finger picks a card up with a long press, and a mouse with a drag. The card then follows the pointer, the other
 * cards make space, and the board scrolls at its edges. A card that the app moves flies to its new column. For a small
 * board in a page that scrolls, use [CfBoard].
 *
 * @param onMove changes [columns], for example with [cfMoveBoardItems]. The change can come later: until then the board
 * shows the card at its new place.
 * @param onMoveColumn lets people move a column with its header.
 */
@Composable
public fun CfBoardArea(
    columns: List<CfBoardColumn>,
    onMove: (CfBoardMove) -> Unit,
    modifier: Modifier = Modifier,
    onMoveColumn: ((CfBoardColumnMove) -> Unit)? = null,
    labels: CfBoardLabels = cfBoardLabels(),
    content: @Composable CfBoardAreaScope.() -> Unit,
) {
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val motion = CofobTheme.motion
    val density = LocalDensity.current
    val state = remember { BoardAreaState(scope, columns) }
    state.haptic = haptic
    state.motion = motion
    state.density = density
    state.labels = labels
    state.onMove = onMove
    state.onMoveColumn = onMoveColumn
    state.update(columns)
    val area = remember(state) { CfBoardAreaScope(state) }
    LaunchedEffect(state.isDragging) { if (state.isDragging) state.scrollAtEdges() }
    LaunchedEffect(state.waiting) { state.forgetWaiting() }
    Box(modifier.onPlaced { state.root = it }.boardDrag(state)) {
        area.content()
        state.lifted.forEach { lifted -> key(lifted.id, lifted.isColumn) { LiftedPicture(lifted, state, area) } }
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

/** Places the columns of a [CfBoardArea]. */
@Stable
public class CfBoardAreaScope internal constructor(private val state: BoardAreaState) {
    /** The columns as people see them, also while they move a card. */
    public val columns: List<CfBoardColumn> get() = state.columns

    /** The card in the air, or null. For example, a column at the side can make space for the others. */
    public val drag: CfBoardDrag? get() = state.drag

    /**
     * Columns next to each other. They scroll, and on a narrow screen they stop at the start of a column.
     *
     * @param ids the columns to show, in the order of the board. The default is all of them.
     * @param columnWidth on a narrow screen the columns can be smaller, so that people see the start of the next one.
     * @param header the title and the actions of a column. A long press on it moves the column.
     * @param footer below the cards, for example a button for a new card. It does not scroll.
     * @param end after the last column, for example a button for a new column.
     */
    @Composable
    public fun Columns(
        modifier: Modifier = Modifier,
        ids: Collection<String> = columns.map { it.id },
        columnWidth: Dp = 288.dp,
        contentPadding: PaddingValues = PaddingValues(CofobTheme.metrics.space3),
        surfaceAlpha: Float = 1f,
        emptyLabel: String? = null,
        header: @Composable (CfBoardColumn) -> Unit = { DefaultHeader(it) },
        footer: (@Composable (CfBoardColumn) -> Unit)? = null,
        end: (@Composable () -> Unit)? = null,
    ) {
        val list = rememberLazyListState()
        val motion = CofobTheme.motion
        BoxWithConstraints(modifier) {
            val narrow = maxWidth < 1024.dp
            val width = if (narrow) minOf(maxWidth * 0.86f, columnWidth + 32.dp) else columnWidth
            val snap = rememberSnapFlingBehavior(list, SnapPosition.Start)
            DisposableEffect(list) {
                state.row = list
                onDispose { if (state.row === list) state.row = null }
            }
            LaunchedEffect(state.isDragging) {
                // The edges scroll without a fling, so the row can stop between two columns.
                val first = list.layoutInfo.visibleItemsInfo.firstOrNull()
                if (state.isDragging || !narrow || first == null || !list.canScrollForward) return@LaunchedEffect
                val offset = list.firstVisibleItemScrollOffset
                val index = list.firstVisibleItemIndex + if (offset > first.size / 2) 1 else 0
                if (offset == 0) return@LaunchedEffect
                if (motion.enabled) list.animateScrollToItem(index) else list.scrollToItem(index)
            }
            LazyRow(
                // People also scroll with the empty area below short columns.
                Modifier.fillMaxSize().onPlaced { state.rowPlace = it },
                list,
                contentPadding,
                horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space3),
                flingBehavior = if (narrow) snap else ScrollableDefaults.flingBehavior(),
            ) {
                items(columns.filter { it.id in ids }, { it.id }, { "column" }) { column ->
                    val still = state.isLifted(column.id, isColumn = true)
                    Column(
                        column.id,
                        Modifier.animateItem(
                            if (still) null else motion.effects(),
                            motion.spatial(),
                            if (still) null else motion.effects(),
                        ).width(width),
                        surfaceAlpha,
                        emptyLabel,
                        movable = state.onMoveColumn != null,
                        header,
                        footer,
                    )
                }
                if (end != null) item("cf-end", "end") { Box(Modifier.animateItem()) { end() } }
            }
        }
    }

    /** One column, for example at the side of the others. People cannot move it. */
    @Composable
    public fun Column(
        id: String,
        modifier: Modifier = Modifier,
        surfaceAlpha: Float = 1f,
        emptyLabel: String? = null,
        header: @Composable (CfBoardColumn) -> Unit = { DefaultHeader(it) },
        footer: (@Composable (CfBoardColumn) -> Unit)? = null,
    ) {
        Column(id, modifier, surfaceAlpha, emptyLabel, movable = false, header, footer)
    }

    @Composable
    private fun Column(
        id: String,
        modifier: Modifier,
        surfaceAlpha: Float,
        emptyLabel: String?,
        movable: Boolean,
        header: @Composable (CfBoardColumn) -> Unit,
        footer: (@Composable (CfBoardColumn) -> Unit)?,
    ) {
        val column = columns.find { it.id == id } ?: return
        val metrics = CofobTheme.metrics
        val motion = CofobTheme.motion
        val list = rememberLazyListState()
        val place = remember(id) { ColumnPlace(id, list) }
        DisposableEffect(place) {
            state.places[id] = place
            onDispose { if (state.places[id] === place) state.places -= id }
        }
        place.header = header
        place.surfaceAlpha = surfaceAlpha
        Column(
            modifier
                .onPlaced { place.column = it }
                .placeOf(state.isLifted(id, isColumn = true), metrics.radiusXl)
                .columnSurface(column, surfaceAlpha),
        ) {
            Box(if (movable) Modifier.onPlaced { place.handle = it } else Modifier) { header(column) }
            LazyColumn(
                Modifier.weight(1f, fill = false).fillMaxWidth().onPlaced { place.cards = it },
                list,
                PaddingValues(metrics.space2, metrics.space1),
                verticalArrangement = Arrangement.spacedBy(metrics.space2),
            ) {
                items(column.items, { it.id }, { "card" }) { item ->
                    // The picture that flies shows how the card comes and goes.
                    val still = state.isLifted(item.id)
                    AreaCard(
                        item,
                        state,
                        Modifier.animateItem(
                            if (still) null else motion.effects(),
                            motion.spatial(),
                            if (still || state.isElsewhere(item.id, id)) null else motion.effects(),
                        ),
                    )
                }
            }
            if (column.items.isEmpty() && emptyLabel != null) {
                Text(
                    emptyLabel,
                    Modifier.padding(horizontal = metrics.space4, vertical = metrics.space1),
                    CofobTheme.colors.textMuted,
                    style = cfTextStyle(metrics.fontSm.small),
                )
            }
            if (footer == null) Box(Modifier.size(metrics.space2)) else footer(column)
        }
    }
}

@Composable
private fun DefaultHeader(column: CfBoardColumn) {
    val metrics = CofobTheme.metrics
    Row(
        Modifier.padding(metrics.space4, metrics.space3, metrics.space4, metrics.space1),
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        CfHeading(column.label, Modifier.weight(1f), 2, CfHeadingSize.Sm)
        Text("${column.items.size}", color = CofobTheme.colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
    }
}

@Composable
private fun Modifier.columnSurface(column: CfBoardColumn, alpha: Float): Modifier {
    val shape = RoundedCornerShape(CofobTheme.metrics.radiusXl)
    val surface = CofobTheme.colors.surface
    val color = column.hue?.let { lerp(surface, cfHueColors(it).solid, 0.09f) } ?: surface
    val shadow = if (alpha == 1f) Modifier.shadows(shadowXs(), shape) else Modifier
    return this then shadow.clip(shape).background(color.copy(alpha = alpha))
}

/** An empty frame in place of the content while its picture is in the air. */
@Composable
private fun Modifier.placeOf(lifted: Boolean, radius: Dp): Modifier {
    val colors = CofobTheme.colors
    return drawWithCache {
        val width = 2.dp.toPx()
        val dash = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 5.dp.toPx()))
        val corner = CornerRadius(radius.toPx())
        onDrawWithContent {
            if (!lifted) return@onDrawWithContent drawContent()
            drawRoundRect(colors.accentSoft, cornerRadius = corner)
            drawRoundRect(
                colors.accent.copy(alpha = 0.55f),
                Offset(width / 2, width / 2),
                Size(size.width - width, size.height - width),
                corner,
                Stroke(width, pathEffect = dash),
            )
        }
    }
}

@Composable
private fun AreaCard(item: CfBoardItem, state: BoardAreaState, modifier: Modifier) {
    val requester = remember { FocusRequester() }
    val interactionSource = remember { MutableInteractionSource() }
    DisposableEffect(item.id) { onDispose { state.forget(item.id, requester) } }
    LaunchedEffect(state.refocus) {
        if (state.refocus != item.id) return@LaunchedEffect
        requester.requestFocus()
        state.refocus = null
    }
    val radius = CofobTheme.metrics.radiusLg
    Box(
        modifier
            .fillMaxWidth()
            .onPlaced { state.place(item.id, requester, it) }
            .placeOf(state.isLifted(item.id), radius)
            .onPreviewKeyEvent { onAreaKey(state, item.id, it) }
            .then(if (item.menu == null) Modifier else Modifier.onRightClick { state.menu = item.id })
            .focusRequester(requester)
            .focusRing(interactionSource, radius)
            .then(item.onClick?.let { Modifier.clickable(interactionSource, null, onClick = it) } ?: Modifier)
            .semantics(mergeDescendants = item.onClick != null) {
                if (item.menu != null) onLongClick {
                    state.menu = item.id
                    true
                }
                customActions = moveActions(state.columns, state.labels, item.id).map { (label, move) ->
                    CustomAccessibilityAction(label) {
                        state.move(move)
                        true
                    }
                }
            },
    ) {
        CardSurface(item)
        if (item.menu != null) CardMenu(item, item.menu, state)
    }
}

@Composable
private fun CardMenu(item: CfBoardItem, menu: () -> List<CfMenuEntry>, state: BoardAreaState) {
    val open = state.menu == item.id
    // The menu keeps its items while it closes.
    val items = remember { mutableListOf<CfMenuEntry>() }
    if (open) {
        items.clear()
        items += menu()
    }
    if (items.isEmpty()) return
    CfContextMenu(if (open) Offset.Zero else null, { state.menu = null }, items.toList(), item.onMenuSelect, item.label)
}

@Composable
private fun CardSurface(item: CfBoardItem) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    Column(
        Modifier
            .fillMaxWidth()
            .shadows(shadowXs(), shape)
            .clip(shape)
            .background(colors.surfaceRaised)
            .border(1.dp, colors.border, shape),
    ) {
        item.media?.invoke()
        Column(Modifier.fillMaxWidth().padding(metrics.space3), Arrangement.spacedBy(metrics.space1)) {
            if (item.showLabel || item.content == null) {
                Text(item.label, color = colors.textStrong, fontWeight = CfConstants.fontWeightMedium)
            }
            item.content?.invoke()
        }
    }
}

/** The card or the column that follows the pointer or flies to its place. */
@Composable
private fun LiftedPicture(lifted: Lifted, state: BoardAreaState, scope: CfBoardAreaScope) {
    val density = LocalDensity.current
    val (width, height) = with(density) { lifted.size.run { this.width.toDp() to this.height.toDp() } }
    Box(
        Modifier
            .offset { state.pictureOffset(lifted).round() }
            .size(width, height)
            .graphicsLayer {
                val lift = lifted.lift.value
                rotationZ = LIFT_DEGREES * lift
                scaleX = 1 + LIFT_SCALE * lift
                scaleY = scaleX
                alpha = lifted.alpha.value
            }
            .shadows(shadowLg(), RoundedCornerShape(CofobTheme.metrics.radiusLg))
            .clearAndSetSemantics {},
    ) {
        val column = scope.columns.find { it.id == lifted.id }.takeIf { lifted.isColumn }
        val item = if (lifted.isColumn) null else scope.columns.firstNotNullOfOrNull { list -> list.items.find { it.id == lifted.id } }
        if (item != null) CardSurface(item)
        if (column != null) ColumnPicture(column, state)
    }
}

/** A long column shows only its start, because the picture is no taller than the screen. */
@Composable
private fun ColumnPicture(column: CfBoardColumn, state: BoardAreaState) {
    val metrics = CofobTheme.metrics
    val place = state.places[column.id]
    Column(Modifier.fillMaxWidth().columnSurface(column, 1f)) {
        place?.header?.invoke(column)
        Column(
            Modifier.weight(1f, fill = false).padding(metrics.space2, metrics.space1),
            Arrangement.spacedBy(metrics.space2),
        ) { column.items.drop(place?.list?.firstVisibleItemIndex ?: 0).take(COLUMN_PICTURE_CARDS).forEach { CardSurface(it) } }
        Box(Modifier.size(metrics.space2))
    }
}

private fun onAreaKey(state: BoardAreaState, id: String, event: KeyEvent): Boolean {
    val direction = moveDirection(event) ?: return false
    if (event.type == KeyEventType.KeyDown) state.move(findBoardMove(state.columns, id, direction))
    return true
}

/** The direction of Alt and an arrow key. */
internal fun moveDirection(event: KeyEvent): BoardDirection? = if (!event.isAltPressed) null else when (event.key) {
    Key.DirectionUp -> BoardDirection.Up
    Key.DirectionDown -> BoardDirection.Down
    Key.DirectionLeft -> BoardDirection.Previous
    Key.DirectionRight -> BoardDirection.Next
    else -> null
}

private const val LIFT_DEGREES = 2.5f
private const val LIFT_SCALE = 0.03f
private const val COLUMN_PICTURE_CARDS = 12
