package dev.cofob.design

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import dev.cofob.design.tokens.CfConstants

/**
 * Heading that shows and hides its content. For more than one, use [CfAccordion].
 *
 * @param divided shows a line above and below. Without lines, it is lower and fits directly under other content.
 * @param trailing content after the heading, for example a [CfBadge].
 */
@Composable
public fun CfDisclosure(
    heading: String,
    modifier: Modifier = Modifier,
    initiallyOpen: Boolean = false,
    animate: Boolean = true,
    divided: Boolean = true,
    trailing: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    var open by rememberSaveable { mutableStateOf(initiallyOpen) }
    CfDisclosure(open, { open = it }, heading, modifier, animate, divided, trailing, content)
}

/** [CfDisclosure] with its state in the app. */
@Composable
public fun CfDisclosure(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    heading: String,
    modifier: Modifier = Modifier,
    animate: Boolean = true,
    divided: Boolean = true,
    trailing: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Column(modifier.fillMaxWidth()) {
        val space = if (divided) metrics.space4 else metrics.space2
        if (divided) HorizontalDivider(color = colors.border)
        DisclosureItem(open, onOpenChange, heading, animate, space, trailing) {
            Column(Modifier.fillMaxWidth().padding(bottom = space), content = content)
        }
        if (divided) HorizontalDivider(color = colors.border)
    }
}

@Composable
internal fun DisclosureItem(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    heading: String,
    animate: Boolean,
    space: Dp = CofobTheme.metrics.space4,
    trailing: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val rotation by animateFloatAsState(
        if (open) 180f else 0f,
        if (animate) tween(CfConstants.durationNormal, easing = CfConstants.easeEmphasized) else snap(),
        label = "arrow",
    )
    val expandText = stringResource(R.string.cf_expand)
    val collapseText = stringResource(R.string.cf_collapse)
    Row(
        Modifier
            .focusRing(interactionSource, metrics.radiusXs)
            .fillMaxWidth()
            .clickable(interactionSource, clickIndication(), role = Role.Button) { onOpenChange(!open) }
            .semantics {
                this.heading()
                if (open) {
                    collapse(collapseText) {
                        onOpenChange(false)
                        true
                    }
                } else {
                    expand(expandText) {
                        onOpenChange(true)
                        true
                    }
                }
            }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(vertical = space),
        Arrangement.spacedBy(metrics.space4),
        Alignment.CenterVertically,
    ) {
        Row(Modifier.weight(1f), Arrangement.spacedBy(metrics.space2), Alignment.CenterVertically) {
            Text(heading, Modifier.weight(1f, fill = false), colors.textStrong, fontWeight = CfConstants.fontWeightSemibold)
            trailing?.invoke()
        }
        Icon(CfIcons.ChevronDown, contentDescription = null, Modifier.size(metrics.icon4).rotate(rotation), colors.textStrong)
    }
    val size = if (animate) tween<IntSize>(CfConstants.durationSlow, easing = CfConstants.easeEmphasized) else snap()
    val fade = if (animate) tween<Float>(CfConstants.durationNormal, easing = CfConstants.easeStandard) else snap()
    AnimatedVisibility(open, enter = expandVertically(size) + fadeIn(fade), exit = shrinkVertically(size) + fadeOut(fade)) {
        CompositionLocalProvider(LocalContentColor provides colors.textMuted, content = content)
    }
}
