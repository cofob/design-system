package dev.cofob.design

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerInputChange
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.coerceIn
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * A drawing that screen readers and the arrow keys read as a slider.
 *
 * @param text of the value at [index].
 */
internal fun Modifier.valueSlider(
    label: String,
    text: String,
    index: Int,
    last: Int,
    vararg details: String?,
    onIndexChange: (Int) -> Unit,
): Modifier = this
    .onKeyEvent { event ->
        val next = when (event.key) {
            Key.DirectionLeft, Key.DirectionDown -> index - 1
            Key.DirectionRight, Key.DirectionUp -> index + 1
            Key.MoveHome -> 0
            Key.MoveEnd -> last
            else -> return@onKeyEvent false
        }
        if (event.type == KeyEventType.KeyDown) onIndexChange(next.coerceIn(0, last))
        true
    }
    .semantics {
        contentDescription = (listOf(label) + details).filterNotNull().joinToString()
        stateDescription = text
        progressBarRangeInfo = ProgressBarRangeInfo(index.toFloat(), 0f..last.toFloat().coerceAtLeast(1f), (last - 1).coerceAtLeast(0))
        setProgress { value ->
            onIndexChange(value.roundToInt().coerceIn(0, last))
            true
        }
    }

/**
 * Reports the place of a finger or a mouse as a part of the width, and null at the end. A page still scrolls up and
 * down from here.
 *
 * @param stays only a press moves the cursor, and it stays at its place.
 */
@Composable
internal fun Modifier.cursorInput(stays: Boolean, onMove: (part: Float?) -> Unit): Modifier {
    val currentOnMove by rememberUpdatedState(onMove)
    return pointerInput(stays) {
        fun part(position: Offset) = (position.x / size.width).coerceIn(0f, 1f)
        awaitPointerEventScope {
            var down: PointerInputChange? = null
            while (true) {
                val event = awaitPointerEvent()
                val change = event.changes.first()
                val start = down
                when {
                    event.type == PointerEventType.Exit -> if (!stays && start == null) currentOnMove(null)
                    start == null && change.pressed && !change.previousPressed -> {
                        down = change
                        currentOnMove(part(change.position))
                    }
                    start == null && !stays && !change.pressed && change.type == PointerType.Mouse -> currentOnMove(part(change.position))
                    start != null && (!change.pressed || change.isConsumed) -> {
                        down = null
                        if (!stays) currentOnMove(null)
                    }
                    start != null -> {
                        currentOnMove(part(change.position))
                        val distance = change.position - start.position
                        if (abs(distance.x) > viewConfiguration.touchSlop && abs(distance.x) > abs(distance.y)) change.consume()
                    }
                }
            }
        }
    }
}
