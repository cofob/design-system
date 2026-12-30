package dev.cofob.design

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.isSecondaryPressed
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.round

/**
 * Actions of [content]. The menu opens after a long press, with the right mouse button, and with the menu key. Show
 * the same actions in another place too, because people cannot see that the menu is there.
 *
 * @param label name of the menu, for example `Actions for report.pdf`.
 */
@Composable
public fun CfContextMenu(
    items: List<CfMenuEntry>,
    onSelect: (CfMenuItem) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    content: @Composable () -> Unit,
) {
    val position = remember { mutableStateOf<Offset?>(null) }
    Box(modifier.opensMenu(position).menuSemantics(label, position)) {
        content()
        CfContextMenu(position.value, { position.value = null }, items, onSelect, label, size = size)
    }
}

/**
 * Menu of a row in a list.
 *
 * @param items is only called while the menu is open.
 * @param content puts its modifier on the element that screen readers focus.
 */
@Composable
internal fun RowMenu(
    items: (() -> List<CfMenuEntry>)?,
    onSelect: (CfMenuItem) -> Unit,
    label: String,
    content: @Composable (Modifier) -> Unit,
) {
    if (items == null) {
        content(Modifier)
        return
    }
    val position = remember { mutableStateOf<Offset?>(null) }
    // The menu keeps its items while it closes.
    val shown = remember { mutableListOf<CfMenuEntry>() }
    if (position.value != null) {
        shown.clear()
        shown += items()
    }
    Box(Modifier.opensMenu(position)) {
        content(Modifier.menuSemantics(label, position))
        CfContextMenu(position.value, { position.value = null }, shown.toList(), onSelect, label)
    }
}

@Composable
private fun Modifier.opensMenu(position: MutableState<Offset?>): Modifier {
    val haptic = LocalHapticFeedback.current
    return this
        .onLongPress {
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            position.value = it
        }
        .onRightClick { position.value = it }
        .onPreviewKeyEvent { event ->
            val opens = event.key == Key.Menu || (event.key == Key.F10 && event.isShiftPressed)
            if (opens && event.type == KeyEventType.KeyDown) position.value = Offset.Zero
            opens
        }
}

private fun Modifier.menuSemantics(label: String, position: MutableState<Offset?>) = semantics {
    onLongClick(label) {
        position.value = Offset.Zero
        true
    }
}

/**
 * [CfContextMenu] that the app opens.
 *
 * @param position place of the menu in the parent layout, or null while the menu is closed.
 */
@Composable
public fun CfContextMenu(
    position: Offset?,
    onDismissRequest: () -> Unit,
    items: List<CfMenuEntry>,
    onSelect: (CfMenuItem) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
) {
    // The menu keeps its place while it closes.
    var last by remember { mutableStateOf(IntOffset.Zero) }
    if (position != null) last = position.round()
    val place = rememberFloatingPosition(CfPlacement.Bottom, point = last)
    MenuPopup(position != null, onDismissRequest, place, items, onSelect, label, size, modifier)
}

internal fun Modifier.onRightClick(onClick: (Offset) -> Unit): Modifier = pointerInput(Unit) {
    awaitEachGesture {
        val event = awaitPointerEvent(PointerEventPass.Initial)
        if (event.type == PointerEventType.Press && event.buttons.isSecondaryPressed) {
            event.changes.forEach { it.consume() }
            onClick(event.changes.first().position)
        }
    }
}
