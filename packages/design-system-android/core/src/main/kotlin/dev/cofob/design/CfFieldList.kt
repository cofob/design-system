package dev.cofob.design

import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp

/**
 * Fields that repeat, such as links or guests. The user adds and removes rows.
 *
 * The fields of a row are in one line, if there is space for it.
 *
 * @param createItem makes the item of a new row.
 * @param itemKey identity of an item. It must not change while the user types.
 * @param itemLabel name of a row for screen readers, from its position. The first position is 1.
 * @param columns weights of the fields in one line.
 * @param max largest number of rows.
 */
@Composable
public fun <T> CfFieldList(
    items: List<T>,
    onItemsChange: (List<T>) -> Unit,
    createItem: () -> T,
    modifier: Modifier = Modifier,
    label: String? = null,
    description: String? = null,
    error: String? = null,
    enabled: Boolean = true,
    addLabel: String = stringResource(R.string.cf_add),
    itemLabel: @Composable (position: Int) -> String = { stringResource(R.string.cf_item, it) },
    removeLabel: @Composable (itemLabel: String) -> String = { stringResource(R.string.cf_remove, it) },
    removedLabel: @Composable (itemLabel: String) -> String = { stringResource(R.string.cf_removed, it) },
    columns: List<Float>? = null,
    max: Int = Int.MAX_VALUE,
    itemKey: (T) -> Any? = { it },
    content: @Composable (index: Int, item: T) -> Unit,
) {
    val metrics = CofobTheme.metrics
    val addButton = remember { FocusRequester() }
    var added by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    GroupParts(label, description, error, enabled, modifier.fillMaxWidth()) {
        BoxWithConstraints {
            val wide = maxWidth >= 576.dp
            Column(verticalArrangement = Arrangement.spacedBy(if (wide) metrics.space2 else metrics.space4)) {
                items.forEachIndexed { index, item ->
                    key(itemKey(item)) {
                        if (index > 0 && !wide) HorizontalDivider()
                        val name = itemLabel(index + 1)
                        val removed = removedLabel(name)
                        val row = remember { FocusRequester() }
                        LaunchedEffect(Unit) {
                            if (added && index == items.lastIndex) row.requestFocus()
                            added = false
                        }
                        val showLabels = !wide || index == 0
                        FieldListRow(
                            showLabels,
                            removeLabel(name),
                            onRemove = {
                                message = removed
                                addButton.requestFocus()
                                onItemsChange(items.toMutableList().apply { removeAt(index) })
                            },
                            Modifier.semantics { isTraversalGroup = true }.focusRequester(row).focusGroup(),
                        ) {
                            FieldLine(wide, columns) { content(index, item) }
                        }
                    }
                }
                CfButton(
                    onClick = {
                        added = true
                        onItemsChange(items + createItem())
                    },
                    Modifier.focusRequester(addButton),
                    CfButtonVariant.Secondary,
                    CfSize.Sm,
                    enabled = items.size < max,
                    leading = { TextSizedIcon { Icon(CfIcons.Plus, contentDescription = null) } },
                ) {
                    Text(addLabel)
                }
            }
            Box(
                Modifier.semantics {
                    liveRegion = LiveRegionMode.Polite
                    contentDescription = message
                },
            )
        }
    }
}

@Composable
private fun FieldListRow(
    showLabels: Boolean,
    removeLabel: String,
    onRemove: () -> Unit,
    modifier: Modifier,
    fields: @Composable () -> Unit,
) {
    val metrics = CofobTheme.metrics
    Row(modifier, Arrangement.spacedBy(metrics.space2)) {
        CompositionLocalProvider(LocalLabelWidth provides null, LocalLabelsHidden provides !showLabels) {
            Box(Modifier.weight(1f)) { fields() }
        }
        // The button is next to the first field.
        val labelHeight = with(LocalDensity.current) { metrics.fontMd.small.toDp() } * metrics.lineHeightNormal
        val top = when {
            CofobTheme.style != CfStyle.Cofob -> 12.dp
            showLabels -> labelHeight + metrics.space1_5
            else -> 0.dp
        }
        CfIconButton(onRemove, removeLabel, Modifier.padding(top = top), CfButtonVariant.Ghost) {
            Icon(CfIcons.X, contentDescription = null, tint = CofobTheme.colors.textMuted)
        }
    }
}

/** The fields in one line with these weights, or below each other. */
@Composable
private fun FieldLine(wide: Boolean, weights: List<Float>?, content: @Composable () -> Unit) {
    val gap = CofobTheme.metrics.space3
    Layout(content) { measurables, constraints ->
        val space = gap.roundToPx()
        val all = measurables.indices.map { weights?.getOrNull(it) ?: 1f }
        val free = constraints.maxWidth - space * (measurables.size - 1)
        val placeables = measurables.mapIndexed { index, measurable ->
            val width = if (wide) (free * all[index] / all.sum()).toInt() else constraints.maxWidth
            measurable.measure(Constraints(maxWidth = width.coerceAtLeast(0)))
        }
        val height = if (wide) {
            placeables.maxOfOrNull { it.height } ?: 0
        } else {
            placeables.sumOf { it.height + space } - space
        }
        layout(constraints.maxWidth, height.coerceAtLeast(0)) {
            var x = 0
            var y = 0
            placeables.forEachIndexed { index, placeable ->
                placeable.placeRelative(x, y)
                if (wide) x += (free * all[index] / all.sum()).toInt() + space else y += placeable.height + space
            }
        }
    }
}
