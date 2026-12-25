package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.isSpecified
import dev.cofob.design.tokens.CfConstants

/**
 * Label and messages around a control that is not in this system.
 *
 * Set the name of the control with `contentDescription` in its semantics.
 *
 * @param error replaces [hint].
 */
@Composable
public fun CfField(
    label: String,
    modifier: Modifier = Modifier,
    required: Boolean = false,
    hint: String? = null,
    error: String? = null,
    content: @Composable () -> Unit,
) {
    FieldParts(label, CfSize.Md, required, hint, error, count = null, modifier.fillMaxWidth(), control = content)
}

/**
 * Several controls in one line with one label, such as a width and a height.
 *
 * Use `Modifier.weight(1f)` for the controls. Each one needs its own name for screen readers.
 *
 * @param action content at the end of the line, for example a button.
 * @param error replaces [hint].
 */
@Composable
public fun CfFieldRow(
    label: String,
    modifier: Modifier = Modifier,
    hint: String? = null,
    error: String? = null,
    action: (@Composable () -> Unit)? = null,
    content: @Composable RowScope.() -> Unit,
) {
    val group = modifier.fillMaxWidth().semantics { isTraversalGroup = true }
    FieldParts(label, CfSize.Md, required = false, hint, error, count = null, group) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(LocalLabelWidth provides null) {
                content()
                action?.invoke()
            }
        }
    }
}

/**
 * Different fields that belong together, such as an address.
 *
 * @param enabled false turns off all controls in the group.
 */
@Composable
public fun CfFieldset(
    label: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    error: String? = null,
    enabled: Boolean = true,
    content: @Composable ColumnScope.() -> Unit,
) {
    GroupParts(label, description, error, enabled, modifier) {
        Column(
            Modifier.padding(top = CofobTheme.metrics.space1),
            Arrangement.spacedBy(CofobTheme.metrics.space4),
            content = content,
        )
    }
}

/**
 * Settings with many short fields. In the cofob style, the labels are next to the controls, if there is space.
 *
 * @param labelWidth width of the labels. The default is 30% of the available width.
 */
@Composable
public fun CfFieldLayout(
    modifier: Modifier = Modifier,
    labelWidth: Dp = Dp.Unspecified,
    content: @Composable ColumnScope.() -> Unit,
) {
    val metrics = CofobTheme.metrics
    val sideLabels = CofobTheme.style == CfStyle.Cofob
    BoxWithConstraints(modifier) {
        val em = with(LocalDensity.current) { metrics.fontMd.small.toDp() }
        val width = when {
            !sideLabels || maxWidth <= em * 18 -> null
            labelWidth.isSpecified -> labelWidth
            else -> (maxWidth * 0.3f).coerceIn(em * 6, em * 12)
        }
        CompositionLocalProvider(LocalLabelWidth provides width) {
            Column(
                Modifier.fillMaxWidth(),
                Arrangement.spacedBy(if (sideLabels) metrics.space3 else metrics.space4),
                content = content,
            )
        }
    }
}

/** Width of the labels next to the controls. Without it, the labels are above the controls. */
internal val LocalLabelWidth = compositionLocalOf<Dp?> { null }

/** The labels are in the column headers. Only screen readers get them. */
internal val LocalLabelsHidden = compositionLocalOf { false }

/** False in a disabled [CfFieldset]. */
internal val LocalGroupEnabled = compositionLocalOf { true }

/** Label, control, and message. */
@Composable
internal fun FieldParts(
    label: String?,
    size: CfSize,
    required: Boolean,
    hint: String?,
    error: String?,
    count: CfCharacterCount?,
    modifier: Modifier = Modifier,
    handle: Modifier = Modifier,
    control: @Composable () -> Unit,
) {
    val labelWidth = LocalLabelWidth.current
    val body = Arrangement.spacedBy(CofobTheme.metrics.space1_5)
    if (label == null || labelWidth == null) {
        Column(modifier, body) {
            label?.let { FieldLabel(it, required, handle) }
            control()
            FieldMessage(hint, error, count)
        }
    } else {
        Row(modifier, Arrangement.spacedBy(CofobTheme.metrics.space3)) {
            Box(Modifier.width(labelWidth).heightIn(min = controlHeight(size)), Alignment.CenterStart) {
                FieldLabel(label, required, handle)
            }
            Column(Modifier.weight(1f), body) {
                control()
                FieldMessage(hint, error, count)
            }
        }
    }
}

/**
 * Label, description, error, and content of a group.
 *
 * @param sideLabel in a field layout, the label is next to the content.
 */
@Composable
internal fun GroupParts(
    label: String?,
    description: String?,
    error: String?,
    enabled: Boolean,
    modifier: Modifier = Modifier,
    sideLabel: Boolean = false,
    content: @Composable () -> Unit,
) {
    val metrics = CofobTheme.metrics
    val labelWidth = LocalLabelWidth.current
    val gap = Arrangement.spacedBy(metrics.space2)
    val group = modifier.semantics { isTraversalGroup = true }
    val body: @Composable () -> Unit = {
        description?.let {
            Text(it, color = CofobTheme.colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
        }
        error?.let { ErrorText(it) }
        CompositionLocalProvider(LocalGroupEnabled provides (enabled && LocalGroupEnabled.current), content = content)
    }
    if (sideLabel && label != null && labelWidth != null) {
        Row(group, Arrangement.spacedBy(metrics.space3)) {
            Box(Modifier.width(labelWidth).heightIn(min = metrics.controlHeightMd), Alignment.CenterStart) {
                GroupLabel(label)
            }
            CompositionLocalProvider(LocalLabelWidth provides null) { Column(Modifier.weight(1f), gap) { body() } }
        }
    } else {
        Column(group, gap) {
            label?.let { GroupLabel(it) }
            body()
        }
    }
}

@Composable
private fun GroupLabel(label: String) {
    Text(
        label,
        Modifier.semantics { heading() },
        color = CofobTheme.colors.textStrong,
        style = cfTextStyle(CofobTheme.metrics.fontMd.small, CfConstants.fontWeightSemibold),
    )
}
