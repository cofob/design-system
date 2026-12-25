package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.content.consume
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.center
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import kotlinx.coroutines.withTimeoutOrNull

/** Shows [text] above the content on hover, on keyboard focus, and after a long press. */
@Composable
internal fun TooltipArea(text: String, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val inputMode = LocalInputModeManager.current
    var focused by remember { mutableStateOf(false) }
    var held by remember { mutableStateOf(false) }
    Box(
        modifier
            .hoverable(interactionSource)
            .onFocusChanged { focused = it.hasFocus && inputMode.inputMode == InputMode.Keyboard }
            .pointerInput(Unit) {
                awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false, PointerEventPass.Initial)
                    val released = withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                        waitForUpOrCancellation(PointerEventPass.Initial)
                    }
                    if (released != null || currentEvent.changes.none { it.pressed }) return@awaitEachGesture
                    held = true
                    // The release after a long press is not a click.
                    do {
                        val event = awaitPointerEvent(PointerEventPass.Initial)
                        event.changes.forEach { it.consume() }
                    } while (event.changes.any { it.pressed })
                    held = false
                }
            },
    ) {
        content()
        if (hovered || focused || held) {
            val gap = with(LocalDensity.current) { CofobTheme.metrics.space2.roundToPx() }
            Popup(remember(gap) { AbovePosition(gap) }) { TooltipSurface(text) }
        }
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

/** Above the anchor, or below it at the top of the window. */
private class AbovePosition(private val gap: Int) : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize,
    ): IntOffset {
        val left = anchorBounds.center.x - popupContentSize.width / 2
        val above = anchorBounds.top - gap - popupContentSize.height
        return IntOffset(
            left.coerceIn(0, (windowSize.width - popupContentSize.width).coerceAtLeast(0)),
            if (above >= 0) above else anchorBounds.bottom + gap,
        )
    }
}
