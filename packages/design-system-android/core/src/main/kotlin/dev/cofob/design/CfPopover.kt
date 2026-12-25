package dev.cofob.design

import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.rememberTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import dev.cofob.design.tokens.CfConstants

/**
 * Surface with content next to a button. Put it into a `Box` with the button:
 *
 * ```
 * Box {
 *     CfButton(onClick = { open = true }) { Text("Share") }
 *     CfPopover(open, { open = false }) { Text("Only you can see this note.") }
 * }
 * ```
 *
 * For actions, use [CfDropdownMenu]. For a task with more than one step, use [CfDialog].
 */
@Composable
public fun CfPopover(
    open: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    placement: CfPlacement = CfPlacement.Bottom,
    content: @Composable ColumnScope.() -> Unit,
) {
    // The popup stays until the end of the animation.
    val visible = remember { MutableTransitionState(false) }
    visible.targetState = open
    if (!visible.currentState && !visible.targetState) return
    val position = rememberFloatingPosition(placement)
    val transition = rememberTransition(visible, label = "popover")
    val progress by transition.animateFloat(
        { tween(CfConstants.durationNormal, easing = CfConstants.easeEmphasized) },
        label = "progress",
    ) { if (it) 1f else 0f }
    val cofob = CofobTheme.style == CfStyle.Cofob
    val metrics = CofobTheme.metrics
    val name = stringResource(R.string.cf_popover)
    Popup(position, onDismissRequest, PopupProperties(focusable = true)) {
        Surface(
            Modifier
                .graphicsLayer {
                    alpha = progress
                    scaleX = 0.95f + 0.05f * progress
                    scaleY = 0.95f + 0.05f * progress
                    transformOrigin = position.transformOrigin
                }
                .semantics { paneTitle = name },
            shape = if (cofob) RoundedCornerShape(metrics.radiusLg) else MaterialTheme.shapes.medium,
            color = CofobTheme.colors.surfaceRaised,
            contentColor = CofobTheme.colors.text,
            shadowElevation = 8.dp,
            border = if (cofob) BorderStroke(1.dp, CofobTheme.colors.border) else null,
        ) {
            Column(
                modifier
                    .widthIn(min = 192.dp * metrics.densityScale, max = 384.dp)
                    .padding(metrics.space4),
                content = content,
            )
        }
    }
}
