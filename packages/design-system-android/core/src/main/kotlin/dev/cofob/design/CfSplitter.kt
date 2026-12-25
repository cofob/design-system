package dev.cofob.design

import android.view.PointerIcon as AndroidPointerIcon
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsDraggedAsState
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.mapSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerIcon
import androidx.compose.ui.input.pointer.pointerHoverIcon
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** Size of a pane: a length, or a share of the splitter. */
@Immutable
public sealed class CfPaneSize {
    public data class Fixed(val size: Dp) : CfPaneSize()

    /** From 0 to 1. */
    public data class Share(val share: Float) : CfPaneSize()

    internal fun resolve(total: Dp): Dp = when (this) {
        is Fixed -> size
        is Share -> total * share
    }
}

/**
 * One pane of [CfSplitter]. The last pane without a [size] takes the space that remains.
 *
 * @param label name of the line that changes the size of this pane, for screen readers.
 * @param size until a person changes it, and after a double tap on the line.
 */
@Immutable
public class CfSplitterPane(
    public val id: String,
    public val label: String? = null,
    public val size: CfPaneSize? = null,
    public val min: CfPaneSize = CfPaneSize.Fixed(40.dp),
    public val max: CfPaneSize? = null,
    public val content: @Composable () -> Unit,
)

/** The sizes that a person changed, by the ID of the pane. */
@Stable
public class CfSplitterState(initialSizes: Map<String, Dp> = emptyMap()) {
    public var sizes: Map<String, Dp> by mutableStateOf(initialSizes)
}

/** A [CfSplitterState] that survives a rotation of the device. */
@Composable
public fun rememberCfSplitterState(initialSizes: Map<String, Dp> = emptyMap()): CfSplitterState =
    rememberSaveable(saver = SplitterSaver) { CfSplitterState(initialSizes) }

private val SplitterSaver = mapSaver(
    save = { state: CfSplitterState -> state.sizes.mapValues { it.value.value } },
    restore = { saved -> CfSplitterState(saved.mapValues { (it.value as Float).dp }) },
)

/**
 * Panes with lines between them that change their sizes. Use it on tablets and in windows. A phone shows one pane at a time.
 *
 * @param orientation with [CfOrientation.Vertical], the panes are below each other.
 * @param onSizesCommit after a drag or a key press, for example to save the sizes.
 */
@Composable
public fun CfSplitter(
    panes: List<CfSplitterPane>,
    modifier: Modifier = Modifier,
    state: CfSplitterState = rememberCfSplitterState(),
    orientation: CfOrientation = CfOrientation.Horizontal,
    onSizesCommit: (Map<String, Dp>) -> Unit = {},
) {
    val vertical = orientation == CfOrientation.Vertical
    BoxWithConstraints(modifier.fillMaxSize()) {
        val total = if (vertical) maxHeight else maxWidth
        val sizes = PaneSizes(panes, state.sizes, total)
        Layout(
            content = {
                panes.forEach { key(it.id) { Box(propagateMinConstraints = true) { it.content() } } }
                for (index in 0 until panes.lastIndex) {
                    SplitterLine(sizes, if (index < sizes.flexible) index else index + 1, state, vertical, onSizesCommit)
                }
            },
        ) { measurables, constraints ->
            val line = 1.dp.roundToPx()
            val target = LineTarget.roundToPx()
            val length = if (vertical) constraints.maxHeight else constraints.maxWidth
            val lengths = sizes.current.map { it.roundToPx() }.toMutableList()
            // The rounding must not move the last edge.
            lengths[sizes.flexible] += length - line * panes.lastIndex - lengths.sum()
            val placeables = measurables.mapIndexed { index, measurable ->
                val size = (lengths.getOrNull(index) ?: target).coerceAtLeast(0)
                measurable.measure(
                    if (vertical) {
                        Constraints.fixed(constraints.maxWidth, size)
                    } else {
                        Constraints.fixed(size, constraints.maxHeight)
                    },
                )
            }
            layout(constraints.maxWidth, constraints.maxHeight) {
                var position = 0
                lengths.forEachIndexed { index, size ->
                    placeables[index].placeRelative(if (vertical) 0 else position, if (vertical) position else 0)
                    position += size
                    placeables.getOrNull(lengths.size + index)?.let {
                        val start = position - (target - line) / 2
                        it.placeRelative(if (vertical) 0 else start, if (vertical) start else 0)
                    }
                    position += line
                }
            }
        }
    }
}

private val LineTarget = 25.dp

private class PaneSizes(val panes: List<CfSplitterPane>, changed: Map<String, Dp>, private val total: Dp) {
    val flexible = panes.indexOfLast { it.size == null }.let { if (it < 0) panes.lastIndex else it }
    private val mins = panes.map { it.min.resolve(total) }
    val current: List<Dp>

    init {
        val space = total - 1.dp * panes.lastIndex
        val sizes = panes.mapIndexed { index, pane ->
            val wanted = changed[pane.id] ?: pane.size?.resolve(total) ?: (total / panes.size)
            if (index == flexible) 0.dp else minOf(wanted, pane.max?.resolve(total) ?: Dp.Infinity).coerceAtLeast(mins[index])
        }.toMutableList()
        // Without enough space, the panes at the end become smaller first.
        var missing = sizes.fold(mins[flexible]) { sum, size -> sum + size } - space
        for (index in sizes.indices.reversed()) {
            if (index == flexible || missing <= 0.dp) continue
            val cut = minOf(missing, sizes[index] - mins[index])
            sizes[index] -= cut
            missing -= cut
        }
        sizes[flexible] = (space - sizes.fold(0.dp) { sum, size -> sum + size }).coerceAtLeast(0.dp)
        current = sizes
    }

    fun range(index: Int): ClosedRange<Dp> {
        val free = current[index] + (current[flexible] - mins[flexible]).coerceAtLeast(0.dp)
        val max = minOf(free, panes[index].max?.resolve(total) ?: Dp.Infinity)
        return mins[index]..maxOf(mins[index], max)
    }
}

/** The line that changes the pane at [index]. */
@Composable
private fun SplitterLine(
    sizes: PaneSizes,
    index: Int,
    state: CfSplitterState,
    vertical: Boolean,
    onSizesCommit: (Map<String, Dp>) -> Unit,
) {
    val colors = CofobTheme.colors
    val density = LocalDensity.current
    val rtl = !vertical && LocalLayoutDirection.current == LayoutDirection.Rtl
    val pane = sizes.panes[index]
    val before = index < sizes.flexible
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focused by interactionSource.collectIsFocusedAsState()
    val dragged by interactionSource.collectIsDraggedAsState()
    val currentSizes by rememberUpdatedState(sizes)
    val commit by rememberUpdatedState(onSizesCommit)
    var length by remember { mutableStateOf(0.dp) }
    val resize: (Dp) -> Unit = { next ->
        val range = currentSizes.range(index)
        state.sizes += pane.id to next.coerceIn(range.start, range.endInclusive)
    }
    val label = pane.label ?: stringResource(R.string.cf_resize)
    val size = sizes.current[index]
    val range = sizes.range(index)
    val pointer = if (vertical) AndroidPointerIcon.TYPE_VERTICAL_DOUBLE_ARROW else AndroidPointerIcon.TYPE_HORIZONTAL_DOUBLE_ARROW
    Box(
        Modifier
            .pointerHoverIcon(PointerIcon(pointer))
            .hoverable(interactionSource)
            .pointerInput(pane.id) {
                detectTapGestures(
                    onDoubleTap = {
                        state.sizes -= pane.id
                        commit(state.sizes)
                    },
                )
            }
            .draggable(
                rememberDraggableState { delta ->
                    length += with(density) { delta.toDp() } * (if (before) 1 else -1)
                    resize(length)
                },
                if (vertical) Orientation.Vertical else Orientation.Horizontal,
                interactionSource = interactionSource,
                onDragStarted = { length = currentSizes.current[index] },
                onDragStopped = { commit(state.sizes) },
                reverseDirection = rtl,
            )
            .onKeyEvent { event ->
                if (event.type != KeyEventType.KeyDown) return@onKeyEvent false
                val step = if (before != rtl) 16.dp else (-16).dp
                val next = when (event.key) {
                    if (vertical) Key.DirectionUp else Key.DirectionLeft -> size - step
                    if (vertical) Key.DirectionDown else Key.DirectionRight -> size + step
                    Key.MoveHome -> range.start
                    Key.MoveEnd -> range.endInclusive
                    else -> return@onKeyEvent false
                }
                resize(next)
                commit(state.sizes)
                true
            }
            .focusable(interactionSource = interactionSource)
            .semantics {
                contentDescription = label
                progressBarRangeInfo = ProgressBarRangeInfo(size.value, range.start.value..range.endInclusive.value)
                setProgress {
                    resize(it.dp)
                    commit(state.sizes)
                    true
                }
            },
        Alignment.Center,
    ) {
        val active = focused || dragged
        val color = if (active || hovered) colors.focus else colors.border
        val width = if (active) 3.dp else 1.dp
        Box((if (vertical) Modifier.fillMaxWidth().height(width) else Modifier.fillMaxHeight().width(width)).background(color))
    }
}
