package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CornerSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonGroupDefaults
import androidx.compose.material3.ButtonShapes
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex

public enum class CfOrientation { Horizontal, Vertical }

/**
 * Buttons for actions on the same object. Pass each button as its own lambda.
 *
 * @param label name of the group for screen readers.
 * @param attached the buttons touch each other.
 */
@Composable
public fun CfButtonGroup(
    label: String,
    vararg buttons: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    attached: Boolean = false,
    orientation: CfOrientation = CfOrientation.Horizontal,
) {
    val vertical = orientation == CfOrientation.Vertical
    val group = modifier.semantics {
        isTraversalGroup = true
        contentDescription = label
    }
    val metrics = CofobTheme.metrics
    if (attached) {
        CofobTheme.style.renderers.ButtonGroup(ButtonGroupProps(buttons.asList(), vertical), group)
    } else if (vertical) {
        Column(group.width(IntrinsicSize.Max), Arrangement.spacedBy(metrics.space2)) {
            buttons.forEach { Box(Modifier.fillMaxWidth(), propagateMinConstraints = true) { it() } }
        }
    } else {
        FlowRow(
            group,
            Arrangement.spacedBy(metrics.space2),
            Arrangement.spacedBy(metrics.space2),
            Alignment.CenterVertically,
        ) {
            buttons.forEach { it() }
        }
    }
}

/** An attached group. */
internal class ButtonGroupProps(val buttons: List<@Composable () -> Unit>, val vertical: Boolean)

@Composable
internal fun CofobButtonGroup(props: ButtonGroupProps, modifier: Modifier) =
    AttachedButtons(props, (-1).dp, modifier) // The borders overlap.

@Composable
internal fun SystemButtonGroup(props: ButtonGroupProps, modifier: Modifier) =
    AttachedButtons(props, ButtonGroupDefaults.ConnectedSpaceBetween, modifier)

@Composable
private fun AttachedButtons(props: ButtonGroupProps, gap: Dp, modifier: Modifier) {
    val content: @Composable () -> Unit = {
        props.buttons.forEachIndexed { index, button ->
            var focused by remember { mutableStateOf(false) }
            val place = AttachedButton(index == 0, index == props.buttons.lastIndex, props.vertical)
            Box(
                Modifier
                    .then(if (props.vertical) Modifier.fillMaxWidth() else Modifier)
                    // The focus ring is over the next button.
                    .zIndex(if (focused) 1f else 0f)
                    .onFocusChanged { focused = it.hasFocus },
                propagateMinConstraints = props.vertical,
            ) {
                CompositionLocalProvider(LocalAttachedButton provides place, content = button)
            }
        }
    }
    if (props.vertical) {
        Column(modifier.width(IntrinsicSize.Max), Arrangement.spacedBy(gap)) { content() }
    } else {
        Row(modifier, Arrangement.spacedBy(gap), Alignment.CenterVertically) { content() }
    }
}

/** Place of a button in an attached group. */
internal data class AttachedButton(val first: Boolean, val last: Boolean, val vertical: Boolean) {
    fun cofobShape(radius: Dp): RoundedCornerShape {
        val before = if (first) radius else 0.dp
        val after = if (last) radius else 0.dp
        return if (vertical) {
            RoundedCornerShape(before, before, after, after)
        } else {
            RoundedCornerShape(topStart = before, bottomStart = before, topEnd = after, bottomEnd = after)
        }
    }

    @Composable
    fun systemShapes(): ButtonShapes {
        val inner = ButtonGroupDefaults.connectedMiddleButtonShapes().shape as RoundedCornerShape
        val outer = CornerSize(percent = 50)
        val shape = inner.copy(
            topStart = if (first) outer else inner.topStart,
            topEnd = if (if (vertical) first else last) outer else inner.topEnd,
            bottomStart = if (if (vertical) last else first) outer else inner.bottomStart,
            bottomEnd = if (last) outer else inner.bottomEnd,
        )
        return ButtonShapes(shape, ButtonGroupDefaults.connectedMiddleButtonPressShape)
    }
}

/** Attached buttons have no space between them, so the button itself is as large as the touch target. */
@Composable
internal fun Modifier.attachedTargetSize(attached: AttachedButton?): Modifier {
    val target = LocalMinimumInteractiveComponentSize.current
    return when {
        attached == null -> this
        attached.vertical -> defaultMinSize(minHeight = target)
        else -> defaultMinSize(minWidth = target)
    }
}

internal val LocalAttachedButton = staticCompositionLocalOf<AttachedButton?> { null }
