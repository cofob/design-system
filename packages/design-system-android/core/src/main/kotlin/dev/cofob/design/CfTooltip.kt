package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventTimeoutCancellationException
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChangedIgnoreConsumed
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.delay

/**
 * Shows [text] on hover, on keyboard focus, and after a long press. The control in [content] needs its own name,
 * because people cannot find the tooltip on a touch screen.
 *
 * @param delay time until the text shows on hover.
 */
@Composable
public fun CfTooltip(
    text: String,
    modifier: Modifier = Modifier,
    placement: CfPlacement = CfPlacement.Top,
    delay: Duration = 1.seconds,
    content: @Composable () -> Unit,
) {
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val inputMode = LocalInputModeManager.current
    var focused by remember { mutableStateOf(false) }
    var held by remember { mutableStateOf(false) }
    var rested by remember { mutableStateOf(false) }
    LaunchedEffect(hovered) {
        if (hovered) delay(delay)
        rested = hovered
    }
    Box(
        modifier
            .hoverable(interactionSource)
            .onFocusChanged { focused = it.hasFocus && inputMode.inputMode == InputMode.Keyboard }
            .onLongPress(onRelease = { held = false }) { held = true },
    ) {
        content()
        if (rested || focused || held) {
            Popup(rememberFloatingPosition(placement, centered = true)) { TooltipSurface(text) }
        }
    }
}

/** A long press on the content. The release after it is not a click. */
internal fun Modifier.onLongPress(
    onRelease: () -> Unit = {},
    onMove: (Offset) -> Unit = {},
    onPress: (Offset) -> Unit,
): Modifier = pointerInput(Unit) {
    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false, PointerEventPass.Initial)
        val isLong = try {
            withTimeout(viewConfiguration.longPressTimeoutMillis) { waitForUpOrCancellation(PointerEventPass.Initial) }
            // The finger went up, or a parent scrolls.
            false
        } catch (_: PointerEventTimeoutCancellationException) {
            true
        }
        if (!isLong) return@awaitEachGesture
        onPress(down.position)
        do {
            val event = awaitPointerEvent(PointerEventPass.Initial)
            event.changes.forEach { it.consume() }
            event.changes.find { it.id == down.id && it.positionChangedIgnoreConsumed() }?.let { onMove(it.position) }
        } while (event.changes.any { it.pressed })
        onRelease()
    }
}

@Composable
private fun TooltipSurface(text: String) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Text(
        text,
        Modifier
            .widthIn(max = 288.dp)
            .background(colors.surfaceInverse, RoundedCornerShape(metrics.radiusSm))
            .padding(horizontal = metrics.space2, vertical = metrics.space1_5)
            // The control has the same name.
            .clearAndSetSemantics {},
        color = colors.textInverse,
        style = cfTextStyle(metrics.fontSm.small, lineHeight = metrics.lineHeightSnug),
    )
}
