package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.MutableIntState
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.ParentDataModifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

public enum class CfProseSize { Narrow, Default, Full }

/**
 * Text of an article: headings, paragraphs, lists, quotes, code, and tables with the correct space between them. Other
 * components can be between the elements.
 *
 * @param size limit of the width.
 * @param readableText limits the length of the lines of text, but not the width of code and tables.
 */
@Composable
public fun CfProse(
    modifier: Modifier = Modifier,
    size: CfProseSize = CfProseSize.Narrow,
    readableText: Boolean = false,
    content: @Composable CfProseScope.() -> Unit,
) {
    val width = when (size) {
        CfProseSize.Narrow -> Modifier.widthIn(max = CfConstants.contentNarrow)
        CfProseSize.Default -> Modifier.widthIn(max = CfConstants.contentDefault)
        CfProseSize.Full -> Modifier
    }
    val style = proseStyle()
    val em = with(LocalDensity.current) { style.fontSize.toDp() }
    val scope = remember(em, readableText) { CfProseScope(em, if (readableText) em * 38 else Dp.Unspecified) }
    CompositionLocalProvider(LocalContentColor provides CofobTheme.colors.text, LocalTextStyle provides style) {
        ProseColumn(modifier.then(width).fillMaxWidth(), ProseMargin(em * 1.5f)) { scope.content() }
    }
}

@Composable
private fun proseStyle(size: TextUnit = CofobTheme.metrics.fontMd.fluid): TextStyle =
    cfTextStyle(size, lineHeight = CofobTheme.metrics.lineHeightNormal + 0.15f)

@DslMarker
public annotation class CfProseMarker

/** Elements of a [CfProse]. */
@CfProseMarker
@Immutable
public class CfProseScope internal constructor(private val em: Dp, private val textWidth: Dp) {
    /** Heading. [level] is from 1 to 6. */
    @Composable
    public fun Heading(text: String, modifier: Modifier = Modifier, level: Int = 2) {
        Heading(AnnotatedString(text), modifier, level)
    }

    @Composable
    public fun Heading(text: AnnotatedString, modifier: Modifier = Modifier, level: Int = 2) {
        val metrics = CofobTheme.metrics
        val colors = CofobTheme.colors
        val size = when (level) {
            1 -> metrics.font3xl
            2 -> metrics.font2xl
            3 -> metrics.fontXl
            4 -> metrics.fontLg
            5 -> metrics.fontMd
            else -> metrics.fontSm
        }.fluid
        val own = with(LocalDensity.current) { size.toDp() }
        Text(
            text,
            modifier.proseMargin(own * 1.5f, own * 0.5f).semantics { heading() },
            if (level == 6) colors.textMuted else colors.textStrong,
            style = cfTextStyle(size, CfConstants.fontWeightSemibold, metrics.lineHeightSnug),
        )
    }

    @Composable
    public fun Paragraph(text: String, modifier: Modifier = Modifier) {
        Paragraph(AnnotatedString(text), modifier)
    }

    /**
     * @param inlineContent pictures in the text, for example emoji.
     */
    @Composable
    public fun Paragraph(
        text: AnnotatedString,
        modifier: Modifier = Modifier,
        inlineContent: Map<String, InlineTextContent> = emptyMap(),
    ) {
        Text(text, modifier.proseMargin(paragraph).widthIn(max = textWidth), inlineContent = inlineContent)
    }

    @Composable
    public fun BulletList(modifier: Modifier = Modifier, content: @Composable CfProseListScope.() -> Unit) {
        val level = LocalListLevel.current
        ProseList(modifier, CfProseListScope(this, em) { Bullet(level) }, content)
    }

    /** @param start number of the first item. */
    @Composable
    public fun NumberedList(
        modifier: Modifier = Modifier,
        start: Int = 1,
        content: @Composable CfProseListScope.() -> Unit,
    ) {
        ProseList(modifier, CfProseListScope(this, em) { Text("${start + it}.", color = CofobTheme.colors.textMuted) }, content)
    }

    @Composable
    private fun ProseList(modifier: Modifier, scope: CfProseListScope, content: @Composable CfProseListScope.() -> Unit) {
        val level = LocalListLevel.current
        CompositionLocalProvider(LocalListLevel provides level + 1) {
            Layout(
                { scope.content() },
                modifier
                    .proseMargin(if (level > 0) em * 0.375f else em)
                    .widthIn(max = textWidth)
                    .semantics { collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1) },
            ) { measurables, constraints ->
                stack(measurables, constraints, ProseMargin(em * 0.375f)) { index, item ->
                    (item.parentData as? ListItemIndex)?.index?.intValue = index
                }
            }
        }
    }

    /** Terms and their meanings. */
    @Composable
    public fun Definitions(items: List<Pair<String, String>>, modifier: Modifier = Modifier) {
        ProseColumn(modifier.proseMargin(em), ProseMargin(0.dp)) {
            for ((term, meaning) in items) {
                Text(
                    term,
                    Modifier.proseMargin(em * 0.75f, 0.dp),
                    CofobTheme.colors.textStrong,
                    fontWeight = CfConstants.fontWeightSemibold,
                )
                Text(meaning, Modifier.padding(start = em * 1.625f))
            }
        }
    }

    @Composable
    public fun Quote(modifier: Modifier = Modifier, content: @Composable CfProseScope.() -> Unit) {
        val colors = CofobTheme.colors
        val metrics = CofobTheme.metrics
        CompositionLocalProvider(LocalContentColor provides colors.textMuted) {
            ProseColumn(
                modifier
                    .proseMargin(em)
                    .widthIn(max = textWidth)
                    .drawBehind {
                        val line = metrics.space1.toPx()
                        val start = if (layoutDirection == LayoutDirection.Ltr) 0f else size.width - line
                        drawRect(colors.marker, Offset(start, 0f), Size(line, size.height))
                    }
                    .padding(start = metrics.space1 + metrics.space4),
                ProseMargin(em * 1.5f),
            ) { content() }
        }
    }

    /** Several lines of code. For a copy button and a title, use [CfCodeBlock]. */
    @Composable
    public fun Code(code: String, modifier: Modifier = Modifier) {
        val colors = CofobTheme.colors
        val metrics = CofobTheme.metrics
        val shape = RoundedCornerShape(metrics.radiusLg)
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            Box(
                modifier
                    .proseMargin(em)
                    .fillMaxWidth()
                    .clip(shape)
                    .background(colors.surface)
                    .border(1.dp, colors.border, shape)
                    .scrollsToTheSide()
                    .padding(metrics.space4),
            ) {
                SelectionContainer { Text(code, softWrap = false, style = codeStyle(LocalTextStyle.current.fontSize * 0.9f)) }
            }
        }
    }

    /** Table with the width of its content. It scrolls to the side when there is no space. For many rows, use [CfTable]. */
    @Composable
    public fun <T> Table(rows: List<T>, columns: List<CfProseColumn<T>>, modifier: Modifier = Modifier) {
        BoxWithConstraints(modifier.proseMargin(em)) {
            Box(Modifier.scrollsToTheSide()) { ProseTable(rows, columns, this@BoxWithConstraints.maxWidth) }
        }
    }

    /** Picture or other content with a caption. */
    @Composable
    public fun Figure(caption: String?, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
        CfFigure(modifier.proseMargin(em), caption, content = content)
    }

    /** Line between two parts of the text. */
    @Composable
    public fun Divider(modifier: Modifier = Modifier) {
        HorizontalDivider(modifier.proseMargin(em * 2), 1.dp, CofobTheme.colors.border)
    }

    private val paragraph @Composable get() = if (LocalListLevel.current > 0) em * 0.375f else em
}

/** Items of a list in a [CfProse]. */
@CfProseMarker
@Immutable
public class CfProseListScope internal constructor(
    private val prose: CfProseScope,
    private val em: Dp,
    private val marker: @Composable (Int) -> Unit,
) {
    /** @param checked shows a task with this state in place of the marker. */
    @Composable
    public fun Item(text: String, modifier: Modifier = Modifier, checked: Boolean? = null) {
        Item(AnnotatedString(text), modifier, checked)
    }

    @Composable
    public fun Item(text: AnnotatedString, modifier: Modifier = Modifier, checked: Boolean? = null) {
        Item(modifier, checked) { Paragraph(text) }
    }

    @Composable
    public fun Item(
        modifier: Modifier = Modifier,
        checked: Boolean? = null,
        content: @Composable CfProseScope.() -> Unit,
    ) {
        val index = remember { mutableIntStateOf(0) }
        val task = when (checked) {
            true -> stringResource(R.string.cf_task_done)
            false -> stringResource(R.string.cf_task_open)
            null -> null
        }
        Row(
            modifier.then(ListItemIndex(index)).semantics(mergeDescendants = task != null) {
                task?.let { stateDescription = it }
            },
        ) {
            Box(Modifier.width(em * 1.625f).padding(end = em * 0.5f), Alignment.TopEnd) {
                if (checked == null) marker(index.intValue) else TaskMark(checked, em)
            }
            ProseColumn(Modifier.weight(1f), ProseMargin(em)) { prose.content() }
        }
    }
}

/** Column of a table in a [CfProse]. [align] is start, center, or end. */
@Immutable
public class CfProseColumn<T>(
    public val align: TextAlign = TextAlign.Start,
    public val header: @Composable () -> Unit,
    public val cell: @Composable (T) -> Unit,
) {
    public constructor(title: String, align: TextAlign = TextAlign.Start, cell: @Composable (T) -> Unit) :
        this(align, { Text(title) }, cell)
}

@Composable
private fun <T> ProseTable(rows: List<T>, columns: List<CfProseColumn<T>>, available: Dp) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val style = cfTextStyle(metrics.fontSm.fluid)
    val header = style.copy(color = colors.textStrong, fontWeight = CfConstants.fontWeightSemibold)
    val padding = Modifier.padding(metrics.space3, metrics.space2)
    Layout(
        {
            columns.forEachIndexed { index, column ->
                val item = Modifier.semantics { heading() }.cellPosition(0, index)
                ProvideTextStyle(header.copy(textAlign = column.align)) { Box(item.then(padding)) { column.header() } }
            }
            rows.forEachIndexed { row, value ->
                columns.forEachIndexed { index, column ->
                    ProvideTextStyle(style.copy(textAlign = column.align)) {
                        Box(Modifier.cellPosition(row + 1, index).then(padding)) { column.cell(value) }
                    }
                }
            }
            repeat(rows.size + 1) { HorizontalDivider(thickness = 1.dp, color = colors.border) }
        },
        Modifier.semantics { collectionInfo = CollectionInfo(rows.size + 1, columns.size) },
    ) { measurables, _ ->
        val cells = measurables.take(columns.size * (rows.size + 1)).chunked(columns.size)
        val widths = columnWidths(
            columns.indices.map { column -> cells.maxOf { it[column].minIntrinsicWidth(Constraints.Infinity) } },
            columns.indices.map { column -> cells.maxOf { it[column].maxIntrinsicWidth(Constraints.Infinity) } },
            available.roundToPx(),
        )
        val placed = cells.map { row -> row.mapIndexed { index, cell -> cell.measure(Constraints(maxWidth = widths[index])) } }
        val lines = measurables.drop(columns.size * cells.size).map { it.measure(Constraints.fixedWidth(widths.sum())) }
        val height = placed.sumOf { row -> row.maxOf { it.height } } + lines.sumOf { it.height }
        layout(widths.sum(), height) {
            var y = 0
            placed.forEachIndexed { index, row ->
                var x = 0
                row.forEachIndexed { column, cell ->
                    val rest = widths[column] - cell.width
                    val shift = when (columns[column].align) {
                        TextAlign.End -> rest
                        TextAlign.Center -> rest / 2
                        else -> 0
                    }
                    cell.placeRelative(x + shift, y)
                    x += widths[column]
                }
                y += row.maxOf { it.height }
                lines[index].placeRelative(0, y)
                y += lines[index].height
            }
        }
    }
}

private fun Modifier.cellPosition(row: Int, column: Int) =
    semantics { collectionItemInfo = CollectionItemInfo(row, 1, column, 1) }

/** Each column gets its full width, or a part of it when all columns together have no space. */
internal fun columnWidths(min: List<Int>, max: List<Int>, available: Int): List<Int> {
    if (max.sum() <= available) return max
    if (min.sum() >= available) return min
    val part = (available - min.sum()).toFloat() / (max.sum() - min.sum())
    return min.zip(max) { small, large -> small + ((large - small) * part).toInt() }
}

/** Marker of an item: a dot, a circle, or a square. */
@Composable
private fun Bullet(level: Int) {
    val color = CofobTheme.colors.textMuted
    val style = LocalTextStyle.current
    // The middle of a small letter in the first line.
    val line = with(LocalDensity.current) { (style.fontSize * style.lineHeight.value).toDp() }
    val em = with(LocalDensity.current) { style.fontSize.toDp() }
    Canvas(Modifier.size(em * 0.3f, line)) {
        val middle = Offset(size.width / 2, size.height / 2 + em.toPx() * 0.05f)
        when (level) {
            0 -> drawCircle(color, size.width / 2, middle)
            1 -> drawCircle(color, size.width / 2, middle, style = Stroke(1.dp.toPx()))
            else -> drawRect(color, middle - Offset(size.width / 2, size.width / 2), Size(size.width, size.width))
        }
    }
}

@Composable
private fun TaskMark(checked: Boolean, em: Dp) {
    val colors = CofobTheme.colors
    val style = LocalTextStyle.current
    val line = with(LocalDensity.current) { (style.fontSize * style.lineHeight.value).toDp() }
    val shape = RoundedCornerShape(CofobTheme.metrics.radiusXs)
    Box(Modifier.height(line), Alignment.Center) {
        Box(
            Modifier
                .size(em)
                .background(if (checked) colors.accent else colors.surface, shape)
                .border(1.dp, if (checked) colors.accent else colors.borderStrong, shape),
        ) {
            if (checked) Icon(CfIcons.Check, null, Modifier.fillMaxSize(), colors.accentContrast)
        }
    }
}

/** Number of lists around the element. Each level has an other marker. */
private val LocalListLevel = compositionLocalOf { 0 }

/** Space above and below an element. Between two elements, only the larger one counts. */
internal data class ProseMargin(val top: Dp, val bottom: Dp = top) : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any = parentData ?: this@ProseMargin
}

private fun Modifier.proseMargin(top: Dp, bottom: Dp = top): Modifier = then(ProseMargin(top, bottom))

/** Receives its position in the list from the layout. */
private data class ListItemIndex(val index: MutableIntState) : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any = parentData ?: this@ListItemIndex
}

/** The elements one below the other. An element without a [ProseMargin] gets the [default] one. */
@Composable
internal fun ProseColumn(modifier: Modifier, default: ProseMargin, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, constraints -> stack(measurables, constraints, default) }
}

private fun MeasureScope.stack(
    measurables: List<Measurable>,
    constraints: Constraints,
    default: ProseMargin,
    onMeasure: (Int, Measurable) -> Unit = { _, _ -> },
): MeasureResult {
    val margins = measurables.map { it.parentData as? ProseMargin ?: default }
    val items = measurables.mapIndexed { index, item ->
        onMeasure(index, item)
        item.measure(constraints.copy(minWidth = 0, minHeight = 0))
    }
    var y = 0
    val tops = items.mapIndexed { index, item ->
        if (index > 0) y += maxOf(margins[index - 1].bottom, margins[index].top).roundToPx()
        y.also { y += item.height }
    }
    val width = constraints.constrainWidth(items.maxOfOrNull { it.width } ?: 0)
    return layout(width, constraints.constrainHeight(y)) {
        items.forEachIndexed { index, item -> item.placeRelative(0, tops[index]) }
    }
}
