package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

public enum class CfStepState { Complete, Current, Upcoming, Error }

/** A step of a [CfStepper]. [state] replaces the state that comes from the current step. */
@Immutable
public class CfStep(
    public val id: String,
    public val label: String,
    public val description: String? = null,
    public val state: CfStepState? = null,
    public val enabled: Boolean = true,
)

/**
 * Steps in a fixed order.
 *
 * @param onStepChange makes the steps buttons.
 */
@Composable
public fun CfStepper(
    steps: List<CfStep>,
    currentStep: String,
    modifier: Modifier = Modifier,
    orientation: CfOrientation = CfOrientation.Horizontal,
    onStepChange: ((String) -> Unit)? = null,
    completeLabel: String = stringResource(R.string.cf_step_complete),
    errorLabel: String = stringResource(R.string.cf_step_error),
) {
    val metrics = CofobTheme.metrics
    val current = steps.indexOfFirst { it.id == currentStep }.coerceAtLeast(0)
    val list = modifier.fillMaxWidth().semantics { collectionInfo = CollectionInfo(steps.size, 1) }
    val item: @Composable (Int, CfStep, Modifier) -> Unit = { index, step, place ->
        val state = step.state ?: when {
            index < current -> CfStepState.Complete
            index == current -> CfStepState.Current
            else -> CfStepState.Upcoming
        }
        val stateLabel = when (state) {
            CfStepState.Complete -> completeLabel
            CfStepState.Error -> errorLabel
            else -> null
        }
        val interactionSource = remember { MutableInteractionSource() }
        val click = if (onStepChange == null) {
            Modifier.semantics(mergeDescendants = true) {}
        } else {
            Modifier
                .focusRing(interactionSource, metrics.radiusMd)
                .clickable(interactionSource, clickIndication(), step.enabled, role = Role.Button) { onStepChange(step.id) }
                .alpha(if (step.enabled) 1f else 0.55f)
        }
        val named = click.semantics {
            collectionItemInfo = CollectionItemInfo(index, 1, 0, 1)
            selected = index == current
            stateLabel?.let { stateDescription = it }
        }
        StepItem(step, state, index, index == steps.lastIndex, orientation, place, named)
    }
    if (orientation == CfOrientation.Horizontal) {
        Row(list) { steps.forEachIndexed { index, step -> item(index, step, Modifier.weight(1f)) } }
    } else {
        Column(list) { steps.forEachIndexed { index, step -> item(index, step, Modifier) } }
    }
}

@Composable
private fun StepItem(
    step: CfStep,
    state: CfStepState,
    index: Int,
    last: Boolean,
    orientation: CfOrientation,
    modifier: Modifier,
    content: Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val diameter = metrics.space8
    val horizontal = orientation == CfOrientation.Horizontal
    val line = if (state == CfStepState.Complete && horizontal) colors.accent else colors.border
    val connector = Modifier.drawBehind {
        if (last) return@drawBehind
        val radius = diameter.toPx() / 2
        val rtl = layoutDirection == LayoutDirection.Rtl
        val width = 1.dp.toPx()
        if (horizontal) {
            val sign = if (rtl) -1 else 1
            val start = size.width / 2 + sign * radius
            drawLine(line, Offset(start, radius), Offset(start + sign * (size.width - 2 * radius), radius), width)
        } else {
            val x = if (rtl) size.width - radius else radius
            drawLine(line, Offset(x, 2 * radius), Offset(x, size.height), width)
        }
    }
    val label: @Composable () -> Unit = {
        val strong = state == CfStepState.Current || state == CfStepState.Error
        Text(
            step.label,
            color = when (state) {
                CfStepState.Error -> colors.danger
                CfStepState.Current -> colors.textStrong
                else -> colors.textMuted
            },
            fontWeight = if (strong) CfConstants.fontWeightSemibold else null,
        )
        step.description?.let {
            val style = cfTextStyle(metrics.fontXs.small, lineHeight = metrics.lineHeightSnug)
            Text(it, Modifier.widthIn(max = 176.dp), colors.textSubtle, style = style)
        }
    }
    if (horizontal) {
        Column(
            modifier.then(connector).then(content),
            Arrangement.spacedBy(metrics.space1),
            Alignment.CenterHorizontally,
        ) {
            StepIndicator(state, index)
            CompositionLocalProvider(LocalTextStyle provides LocalTextStyle.current.copy(textAlign = TextAlign.Center)) {
                label()
            }
        }
    } else {
        Row(
            modifier
                .fillMaxWidth()
                .then(connector)
                .padding(bottom = if (last) 0.dp else metrics.space3)
                .then(content)
                .heightIn(min = metrics.space12),
            Arrangement.spacedBy(metrics.space3),
        ) {
            StepIndicator(state, index)
            Column(Modifier.padding(top = 3.dp)) { label() }
        }
    }
}

@Composable
private fun StepIndicator(state: CfStepState, index: Int) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val (container, content) = when (state) {
        CfStepState.Upcoming -> colors.surfaceRaised to colors.textMuted
        CfStepState.Error -> colors.dangerSolid to colors.dangerContrast
        else -> colors.accent to colors.accentContrast
    }
    Box(
        Modifier
            .size(metrics.space8)
            .background(container, CircleShape)
            .border(1.dp, if (state == CfStepState.Upcoming) colors.borderStrong else container, CircleShape)
            // The state is in the semantics of the step.
            .clearAndSetSemantics {},
        Alignment.Center,
    ) {
        if (state == CfStepState.Complete) {
            Icon(CfIcons.Check, contentDescription = null, Modifier.size(metrics.icon4), content)
        } else {
            val text = if (state == CfStepState.Error) "!" else "${index + 1}"
            val limit = with(LocalDensity.current) { (metrics.space8 * 0.5f).toSp() }
            val fontSize = metrics.fontSm.small
            Text(
                text,
                color = content,
                style = cfTextStyle(
                    if (fontSize.value > limit.value) limit else fontSize,
                    CfConstants.fontWeightSemibold,
                    lineHeight = 1f,
                ),
            )
        }
    }
}
