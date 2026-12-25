package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified
import dev.cofob.design.tokens.CfConstants

/**
 * A column of [CfTable].
 *
 * @param width a fixed width. Without it, the column gets a part of the free width by its [weight].
 * @param numeric puts the cells at the end, with digits of the same width.
 * @param sortKey the column can be sorted, and [CfTableSort] has this key.
 */
@Immutable
public class CfTableColumn<T>(
    public val title: String,
    public val weight: Float = 1f,
    public val width: Dp = Dp.Unspecified,
    public val numeric: Boolean = false,
    public val sortKey: String? = null,
    public val cell: @Composable (T) -> Unit,
)

/** The column with the arrow. */
public data class CfTableSort(val column: String, val ascending: Boolean = true)

/**
 * Adds a checkbox to each row, and one to the header for all rows.
 *
 * @param rowLabel name of the checkbox of a row for screen readers.
 */
@Immutable
public class CfTableSelection<T>(
    public val selected: Set<T>,
    public val onSelectedChange: (Set<T>) -> Unit,
    public val allLabel: String,
    public val enabled: (T) -> Boolean = { true },
    public val rowLabel: (T) -> String,
)

/**
 * Rows with columns that people compare. It draws only the visible rows. The header stays at the top, and the first
 * column has the names of the rows.
 *
 * @param label name of the table for screen readers.
 * @param key identity of a row, for its state. It must fit into a `Bundle`.
 * @param minWidth the table scrolls to the side when the screen is narrower.
 * @param current the row that is open next to the table.
 * @param sort the order of the [rows]. The app sorts them.
 * @param loadingRows number of placeholders to show in place of the rows.
 * @param empty content to show when there are no rows.
 */
@Composable
public fun <T> CfTable(
    rows: List<T>,
    columns: List<CfTableColumn<T>>,
    label: String,
    modifier: Modifier = Modifier,
    key: ((T) -> Any)? = null,
    caption: String? = null,
    minWidth: Dp = 120.dp * columns.size,
    striped: Boolean = true,
    mutedHeader: Boolean = false,
    bordered: Boolean = true,
    verticalAlignment: Alignment.Vertical = Alignment.Top,
    current: (T) -> Boolean = { false },
    sort: CfTableSort? = null,
    onSortChange: (CfTableSort) -> Unit = {},
    selection: CfTableSelection<T>? = null,
    loadingRows: Int = 0,
    loadingLabel: String = stringResource(R.string.cf_loading),
    state: LazyListState = rememberLazyListState(),
    empty: (@Composable () -> Unit)? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    val frame = if (bordered) Modifier.clip(shape).border(1.dp, colors.border, shape) else Modifier
    BoxWithConstraints(modifier.fillMaxWidth().then(frame).background(colors.surface)) {
        CompositionLocalProvider(
            LocalTextStyle provides cfTextStyle(metrics.tableFontSize),
            LocalContentColor provides colors.text,
        ) {
            BarLayout(
                Modifier.horizontalScroll(rememberScrollState()).width(maxOf(maxWidth, minWidth)),
                top = {
                    caption?.let { TableCaption(it) }
                    TableHeader(rows, columns, mutedHeader, sort, onSortChange, selection)
                },
                fill = false,
            ) {
                when {
                    loadingRows > 0 -> TableSkeleton(columns, loadingRows, loadingLabel, selection != null)
                    rows.isEmpty() && empty != null -> TableEmpty(empty)
                    else -> LazyColumn(
                        Modifier.semantics {
                            contentDescription = label
                            collectionInfo = CollectionInfo(rows.size, columns.size)
                        },
                        state,
                    ) {
                        itemsIndexed(rows, key?.let { { _, row -> it(row) } }) { index, row ->
                            TableRow(index, row, columns, striped, verticalAlignment, current(row), selection)
                            if (index < rows.lastIndex) HorizontalDivider(color = colors.border)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TableCaption(text: String) {
    val metrics = CofobTheme.metrics
    Text(
        text,
        Modifier.semantics { heading() }.padding(metrics.tableCellPaddingInline, metrics.tableCellPaddingBlock),
        CofobTheme.colors.textStrong,
        fontWeight = CfConstants.fontWeightSemibold,
    )
    HorizontalDivider(color = CofobTheme.colors.border)
}

@Composable
private fun <T> TableHeader(
    rows: List<T>,
    columns: List<CfTableColumn<T>>,
    muted: Boolean,
    sort: CfTableSort?,
    onSortChange: (CfTableSort) -> Unit,
    selection: CfTableSelection<T>?,
) {
    val colors = CofobTheme.colors
    Row(
        Modifier.fillMaxWidth().background(if (muted) colors.surfaceMuted else colors.tableHeader),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CompositionLocalProvider(
            LocalContentColor provides if (muted) colors.textStrong else colors.tableHeaderText,
            LocalTextStyle provides LocalTextStyle.current.copy(fontWeight = CfConstants.fontWeightSemibold),
        ) {
            selection?.let { AllCheckbox(rows, it) }
            columns.forEach { column ->
                if (column.sortKey == null) {
                    TableCell(column, Modifier.semantics { heading() }) { Text(column.title) }
                } else {
                    SortCell(column, column.sortKey, sort?.takeIf { it.column == column.sortKey }?.ascending, onSortChange)
                }
            }
        }
    }
    HorizontalDivider(color = colors.border)
}

/** The space of a cell in its row. */
private fun Modifier.cellWidth(column: CfTableColumn<*>, row: RowScope): Modifier =
    if (column.width.isSpecified) width(column.width) else with(row) { weight(column.weight) }

@Composable
private fun RowScope.TableCell(column: CfTableColumn<*>, modifier: Modifier, content: @Composable () -> Unit) {
    val metrics = CofobTheme.metrics
    val style = LocalTextStyle.current
    Box(
        Modifier.cellWidth(column, this).then(modifier).padding(metrics.tableCellPaddingInline, metrics.tableCellPaddingBlock),
        if (column.numeric) Alignment.TopEnd else Alignment.TopStart,
    ) {
        if (column.numeric) {
            CompositionLocalProvider(
                LocalTextStyle provides style.copy(fontFeatureSettings = "tnum", textAlign = TextAlign.End),
                content = content,
            )
        } else {
            Column { content() }
        }
    }
}

/** The header of a column that sorts the table. [ascending] is null when another column has the order. */
@Composable
private fun RowScope.SortCell(
    column: CfTableColumn<*>,
    sortKey: String,
    ascending: Boolean?,
    onSortChange: (CfTableSort) -> Unit,
) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val color = LocalContentColor.current
    val state = ascending?.let { stringResource(if (it) R.string.cf_sorted_ascending else R.string.cf_sorted_descending) }
    val ring = metrics.focusWidth + metrics.focusOffset
    Row(
        Modifier.cellWidth(column, this)
            .clickable(interactionSource, clickIndication(), onClickLabel = stringResource(R.string.cf_sort), role = Role.Button) {
                onSortChange(CfTableSort(sortKey, ascending != true))
            }
            .semantics {
                heading()
                state?.let { stateDescription = it }
            }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(ring)
            .focusRing(interactionSource, metrics.radiusSm)
            .background(
                if (interactionSource.isHighlighted()) color.copy(alpha = 0.1f) else Color.Transparent,
                RoundedCornerShape(metrics.radiusSm),
            )
            .padding(metrics.tableCellPaddingInline - ring, (metrics.tableCellPaddingBlock - ring).coerceAtLeast(0.dp)),
        Arrangement.spacedBy(metrics.space1_5, if (column.numeric) Alignment.End else Alignment.Start),
        Alignment.CenterVertically,
    ) {
        val arrow: @Composable () -> Unit = { SortArrow(ascending) }
        if (column.numeric) arrow()
        Text(column.title, Modifier.weight(1f, fill = false))
        if (!column.numeric) arrow()
    }
}

/** Two small arrows, or one large arrow in the direction of the order. */
@Composable
private fun SortArrow(ascending: Boolean?) {
    val color = LocalContentColor.current
    val scale = CofobTheme.metrics.densityScale
    Canvas(Modifier.size(8.dp * scale, 12.dp * scale)) {
        fun triangle(tip: Float, base: Float) = Path().apply {
            moveTo(size.width / 2, tip * size.height)
            lineTo(size.width, base * size.height)
            lineTo(0f, base * size.height)
            close()
        }
        when (ascending) {
            true -> drawPath(triangle(0.29f, 0.71f), color)
            false -> drawPath(triangle(0.71f, 0.29f), color)
            null -> {
                drawPath(triangle(0f, 0.42f), color, alpha = 0.55f)
                drawPath(triangle(1f, 0.58f), color, alpha = 0.55f)
            }
        }
    }
}

@Composable
private fun <T> TableRow(
    index: Int,
    row: T,
    columns: List<CfTableColumn<T>>,
    striped: Boolean,
    verticalAlignment: Alignment.Vertical,
    current: Boolean,
    selection: CfTableSelection<T>?,
) {
    val colors = CofobTheme.colors
    val marked = current || selection != null && row in selection.selected
    val background = when {
        marked -> colors.accentSoft
        striped && index % 2 == 1 -> colors.surfaceMuted
        else -> colors.surface
    }
    Row(
        Modifier
            .fillMaxWidth()
            .background(background)
            .drawBehind {
                val width = 3.dp.toPx()
                val left = if (layoutDirection == LayoutDirection.Rtl) size.width - width else 0f
                if (marked) drawRect(colors.accent, Offset(left, 0f), Size(width, size.height))
            },
        verticalAlignment = verticalAlignment,
    ) {
        selection?.let {
            RowCheckbox(
                if (row in it.selected) ToggleableState.On else ToggleableState.Off,
                it.rowLabel(row),
                it.enabled(row),
            ) { it.onSelectedChange(if (row in it.selected) it.selected - row else it.selected + row) }
        }
        columns.forEachIndexed { position, column ->
            val place = Modifier.semantics(mergeDescendants = true) {
                collectionItemInfo = CollectionItemInfo(index, 1, position, 1)
                if (current && position == 0) selected = true
            }
            TableCell(column, place) {
                if (position == 0) {
                    CompositionLocalProvider(
                        LocalContentColor provides colors.textStrong,
                        LocalTextStyle provides LocalTextStyle.current.copy(fontWeight = CfConstants.fontWeightSemibold),
                    ) { column.cell(row) }
                } else {
                    column.cell(row)
                }
            }
        }
    }
}

@Composable
private fun <T> AllCheckbox(rows: List<T>, selection: CfTableSelection<T>) {
    val available = rows.filter(selection.enabled)
    val count = available.count { it in selection.selected }
    val state = when (count) {
        0 -> ToggleableState.Off
        available.size -> ToggleableState.On
        else -> ToggleableState.Indeterminate
    }
    RowCheckbox(state, selection.allLabel, available.isNotEmpty()) {
        selection.onSelectedChange(
            if (state == ToggleableState.On) selection.selected - available.toSet() else selection.selected + available,
        )
    }
}

@Composable
private fun RowCheckbox(state: ToggleableState, label: String, enabled: Boolean, onClick: () -> Unit) {
    val props = ChoiceProps(Role.Checkbox, state, onClick, CfSize.Md, enabled, description = null, error = null) {
        ChoiceLabel(label, hidden = true)
    }
    CofobTheme.style.renderers.Choice(props, Modifier.padding(start = CofobTheme.metrics.space2).width(checkboxWidth()))
}

@Composable
@ReadOnlyComposable
private fun checkboxWidth(): Dp = maxOf(32.dp, LocalMinimumInteractiveComponentSize.current)

@Composable
private fun TableSkeleton(columns: List<CfTableColumn<*>>, count: Int, label: String, selectable: Boolean) {
    val metrics = CofobTheme.metrics
    Column(
        Modifier.semantics {
            contentDescription = label
            liveRegion = LiveRegionMode.Polite
        },
    ) {
        repeat(count) { index ->
            Row {
                if (selectable) Spacer(Modifier.width(metrics.space2 + checkboxWidth()))
                columns.forEach { column ->
                    TableCell(column, Modifier) {
                        // Keeps the height of a line.
                        Box(contentAlignment = if (column.numeric) Alignment.CenterEnd else Alignment.CenterStart) {
                            Text("")
                            CfSkeleton(Modifier.fillMaxWidth(0.6f))
                        }
                    }
                }
            }
            if (index < count - 1) HorizontalDivider(color = CofobTheme.colors.border)
        }
    }
}

@Composable
private fun TableEmpty(content: @Composable () -> Unit) {
    val metrics = CofobTheme.metrics
    CompositionLocalProvider(LocalContentColor provides CofobTheme.colors.textMuted, LocalEmptyStateFrame provides false) {
        Box(Modifier.fillMaxWidth().padding(metrics.space4, metrics.space8), Alignment.Center) { content() }
    }
}
