package dev.cofob.design

import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.DropdownMenuPopupPositionProvider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.center
import androidx.compose.ui.unit.dp

/** The side of the anchor where a popover, a menu, or a tooltip opens. Without space, it opens at the other side. */
public enum class CfPlacement { Top, End, Bottom, Start }

/** Places a popup next to its anchor and inside the window. */
internal class FloatingPosition(
    private val placement: CfPlacement,
    /** Distance to the anchor. */
    private val gap: Int,
    /** Distance to the edges of the window. */
    private val margin: Int = 0,
    /** In the middle of the anchor and not at its start. */
    private val centered: Boolean = false,
    /** A point in the anchor instead of the whole anchor. */
    private val point: IntOffset? = null,
) : DropdownMenuPopupPositionProvider {
    override var transformOrigin by mutableStateOf(TransformOrigin.Center)
        private set

    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize,
    ): IntOffset {
        val anchor = if (point == null) anchorBounds else IntRect(anchorBounds.topLeft + point, IntSize.Zero)
        val rtl = layoutDirection == LayoutDirection.Rtl
        val (width, height) = popupContentSize
        val x: Int
        val y: Int
        if (placement == CfPlacement.Top || placement == CfPlacement.Bottom) {
            val fromStart = if (rtl) anchor.right - width else anchor.left
            val fromEnd = if (rtl) anchor.left else anchor.right - width
            x = when {
                centered -> anchor.center.x - width / 2
                fromStart in margin..windowSize.width - margin - width -> fromStart
                else -> fromEnd
            }
            val above = anchor.top - gap - height
            val below = anchor.bottom + gap
            y = when (placement) {
                CfPlacement.Top -> if (above >= margin) above else below
                else -> if (below + height <= windowSize.height - margin || above < margin) below else above
            }
        } else {
            val left = anchor.left - gap - width
            val right = anchor.right + gap
            val fitsRight = right + width <= windowSize.width - margin
            x = if ((placement == CfPlacement.End) != rtl) {
                if (fitsRight || left < margin) right else left
            } else {
                if (left >= margin || !fitsRight) left else right
            }
            y = if (centered) anchor.center.y - height / 2 else anchor.top
        }
        val position = IntOffset(
            x.coerceIn(margin, (windowSize.width - width - margin).coerceAtLeast(margin)),
            y.coerceIn(margin, (windowSize.height - height - margin).coerceAtLeast(margin)),
        )
        transformOrigin = TransformOrigin(
            ((anchor.center.x - position.x).toFloat() / width).coerceIn(0f, 1f),
            ((anchor.center.y - position.y).toFloat() / height).coerceIn(0f, 1f),
        )
        return position
    }
}

@Composable
internal fun rememberFloatingPosition(
    placement: CfPlacement,
    centered: Boolean = false,
    point: IntOffset? = null,
): FloatingPosition {
    val space = CofobTheme.metrics.space2
    val (gap, margin) = with(LocalDensity.current) { space.roundToPx() to 8.dp.roundToPx() }
    return remember(placement, centered, point, gap, margin) {
        FloatingPosition(placement, if (point == null) gap else 0, margin, centered, point)
    }
}
