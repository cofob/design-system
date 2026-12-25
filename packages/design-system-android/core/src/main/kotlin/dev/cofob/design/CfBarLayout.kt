package dev.cofob.design

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.constrainHeight

/**
 * A [top] and a [bottom] that keep their height, and a [content] that gets the height between them. In a parent without
 * a limited height, for example in a scrolling page, the content gets the height that it needs.
 *
 * @param fill the content also takes the height that it does not need.
 */
@Composable
internal fun BarLayout(
    modifier: Modifier = Modifier,
    top: @Composable () -> Unit = {},
    bottom: @Composable () -> Unit = {},
    fill: Boolean = true,
    content: @Composable () -> Unit,
) {
    Layout(
        {
            Column { top() }
            Box(propagateMinConstraints = true) { content() }
            Column { bottom() }
        },
        modifier.fillMaxWidth(),
    ) { (topPart, contentPart, bottomPart), constraints ->
        val bar = constraints.copy(minHeight = 0)
        val above = topPart.measure(bar)
        val below = bottomPart.measure(bar)
        val rest = when {
            constraints.hasBoundedHeight -> (constraints.maxHeight - above.height - below.height).coerceAtLeast(0)
            // A scrolling content does not accept an unlimited height.
            else -> UnlimitedHeight
        }
        val middle = contentPart.measure(
            constraints.copy(minHeight = if (fill && constraints.hasBoundedHeight) rest else 0, maxHeight = rest),
        )
        val height = constraints.constrainHeight(above.height + middle.height + below.height)
        layout(middle.width, height) {
            above.placeRelative(0, 0)
            middle.placeRelative(0, above.height)
            below.placeRelative(0, above.height + middle.height)
        }
    }
}

private const val UnlimitedHeight = 30_000
