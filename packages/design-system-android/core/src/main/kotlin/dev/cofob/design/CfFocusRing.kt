package dev.cofob.design

import androidx.compose.foundation.interaction.FocusInteraction
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.node.DrawModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.invalidateDraw
import androidx.compose.ui.node.requireDensity
import androidx.compose.ui.node.requireLayoutCoordinates
import androidx.compose.ui.platform.InspectorInfo
import androidx.compose.ui.relocation.BringIntoViewModifierNode
import androidx.compose.ui.relocation.bringIntoView
import androidx.compose.ui.unit.Dp
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/**
 * Draws the focus ring outside the bounds of the element.
 *
 * Put it before `alpha` and `clip`, because these cut off the ring. In a scroll container, the ring
 * scrolls into view together with the element.
 */
@Composable
internal fun Modifier.focusRing(interactionSource: InteractionSource, radius: Dp): Modifier = this then
    FocusRingElement(
        interactionSource,
        radius,
        CofobTheme.colors.focus,
        CofobTheme.metrics.focusWidth,
        CofobTheme.metrics.focusOffset,
    )

private data class FocusRingElement(
    val interactionSource: InteractionSource,
    val radius: Dp,
    val color: Color,
    val width: Dp,
    val offset: Dp,
) : ModifierNodeElement<FocusRingNode>() {
    override fun create() = FocusRingNode(this)

    override fun update(node: FocusRingNode) = node.update(this)

    override fun InspectorInfo.inspectableProperties() {
        name = "focusRing"
    }
}

private class FocusRingNode(private var ring: FocusRingElement) :
    Modifier.Node(),
    DrawModifierNode,
    BringIntoViewModifierNode {
    private var focused = false
    private var job: Job? = null

    override fun onAttach() = observe()

    fun update(next: FocusRingElement) {
        val source = ring.interactionSource
        ring = next
        if (source != next.interactionSource) observe()
        invalidateDraw()
    }

    private fun observe() {
        job?.cancel()
        focused = false
        job = coroutineScope.launch {
            val active = mutableSetOf<FocusInteraction.Focus>()
            ring.interactionSource.interactions.collect { interaction ->
                when (interaction) {
                    is FocusInteraction.Focus -> active += interaction
                    is FocusInteraction.Unfocus -> active -= interaction.focus
                }
                if (focused != active.isNotEmpty()) {
                    focused = active.isNotEmpty()
                    invalidateDraw()
                }
            }
        }
    }

    override fun ContentDrawScope.draw() {
        drawContent()
        if (!focused) return
        val width = ring.width.toPx()
        val distance = ring.offset.toPx() + width / 2
        val radius = minOf(ring.radius.toPx(), size.minDimension / 2) + distance
        drawRoundRect(
            color = ring.color,
            topLeft = Offset(-distance, -distance),
            size = Size(size.width + 2 * distance, size.height + 2 * distance),
            cornerRadius = CornerRadius(radius),
            style = Stroke(width),
        )
    }

    override suspend fun bringIntoView(childCoordinates: LayoutCoordinates, boundsProvider: () -> Rect?) {
        val reach = with(requireDensity()) { (ring.offset + ring.width).toPx() }
        bringIntoView {
            boundsProvider()?.takeIf { isAttached && childCoordinates.isAttached }?.let { bounds ->
                val origin = requireLayoutCoordinates().localPositionOf(childCoordinates, Offset.Zero)
                bounds.translate(origin).inflate(reach)
            }
        }
    }
}
