package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import dev.cofob.design.tokens.CfConstants
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlinx.coroutines.launch

/**
 * File of a [CfCodeBlock].
 *
 * @param highlightLines numbers of the marked lines, from 1.
 */
@Immutable
public class CfCodeFile(
    public val name: String,
    public val code: String,
    public val language: String? = null,
    public val highlightLines: Set<Int> = emptySet(),
)

/** Texts of the copy button of a code block. */
@Immutable
public class CfCopyLabels(public val copy: String, public val copied: String, public val error: String)

@Composable
public fun cfCopyLabels(
    copy: String = stringResource(R.string.cf_copy),
    copied: String = stringResource(R.string.cf_copied),
    error: String = stringResource(R.string.cf_copy_error),
): CfCopyLabels = CfCopyLabels(copy, copied, error)

/**
 * Code with a copy button. Long lines scroll to the side.
 *
 * @param title for example the name of a file. It is shown in place of the language.
 * @param highlightLines numbers of the marked lines, from 1.
 * @param highlight splits the code into tokens with colors. The package has no highlighter, except [cfTokenizeBash].
 */
@Composable
public fun CfCodeBlock(
    code: String,
    modifier: Modifier = Modifier,
    language: String? = null,
    title: String? = null,
    showLanguage: Boolean = title == null,
    lineNumbers: Boolean = false,
    highlightLines: Set<Int> = emptySet(),
    copyable: Boolean = true,
    copyLabels: CfCopyLabels = cfCopyLabels(),
    copyResetAfter: Duration = 1800.milliseconds,
    highlight: CfCodeHighlighter? = null,
) {
    val name = title ?: listOfNotNull(language, stringResource(R.string.cf_code)).joinToString(" ")
    CodeFrame(
        modifier.semantics { contentDescription = name },
        hasHeader = copyable || title != null || showLanguage && language != null,
        header = {
            val style = codeStyle(CofobTheme.metrics.fontXs.small, CfConstants.fontWeightSemibold)
            title?.let { Text(it, color = CofobTheme.colors.textStrong, style = style) }
            if (showLanguage && language != null) {
                Text(
                    language.uppercase(),
                    Modifier.clearAndSetSemantics {},
                    CofobTheme.colors.textMuted,
                    style = style.copy(letterSpacing = 0.035.em),
                )
            }
        },
        copy = if (copyable) { { CodeCopyButton(code, copyLabels, copyResetAfter) } } else null,
    ) {
        CodeLines(code, language, lineNumbers, highlightLines, highlight)
    }
}

/** Several files in one code block, with a tab for each file. */
@Composable
public fun CfCodeBlock(
    files: List<CfCodeFile>,
    modifier: Modifier = Modifier,
    lineNumbers: Boolean = false,
    copyable: Boolean = true,
    copyLabels: CfCopyLabels = cfCopyLabels(),
    copyResetAfter: Duration = 1800.milliseconds,
    highlight: CfCodeHighlighter? = null,
) {
    var selected by rememberSaveable { mutableIntStateOf(0) }
    val file = files.getOrNull(selected) ?: files.first()
    CodeFrame(
        modifier,
        header = { FileTabs(files, file) { selected = files.indexOf(it) } },
        copy = if (copyable) { { CodeCopyButton(file.code, copyLabels, copyResetAfter) } } else null,
    ) {
        key(file) { CodeLines(file.code, file.language, lineNumbers, file.highlightLines, highlight) }
    }
}

/** The frame and the toolbar of [CfCodeBlock] and [CfTerminalCodeBlock]. */
@Composable
internal fun CodeFrame(
    modifier: Modifier,
    header: @Composable () -> Unit,
    copy: (@Composable () -> Unit)?,
    hasHeader: Boolean = true,
    content: @Composable () -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    Column(modifier.fillMaxWidth().clip(shape).background(colors.surface).border(1.dp, colors.border, shape)) {
        if (hasHeader) {
            Row(
                Modifier
                    .fillMaxWidth()
                    .background(colors.surfaceMuted.copy(alpha = 0.72f))
                    .heightIn(min = metrics.controlHeightMd)
                    .padding(start = metrics.space4, end = if (copy == null) metrics.space4 else metrics.space2),
                Arrangement.spacedBy(metrics.space3),
                Alignment.CenterVertically,
            ) {
                Box(Modifier.weight(1f)) { header() }
                copy?.invoke()
            }
            HorizontalDivider(thickness = 1.dp, color = colors.border)
        }
        // Code has the same direction in all languages.
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) { content() }
    }
}

@Composable
private fun FileTabs(files: List<CfCodeFile>, selected: CfCodeFile, onSelect: (CfCodeFile) -> Unit) {
    val colors = CofobTheme.colors
    Row(
        Modifier.horizontalScroll(rememberScrollState()).selectableGroup(),
        Arrangement.spacedBy(CofobTheme.metrics.space4),
    ) {
        for (file in files) {
            val current = file === selected
            val interactionSource = remember { MutableInteractionSource() }
            Box(
                Modifier
                    .selectable(current, interactionSource, null, role = Role.Tab) { onSelect(file) }
                    .focusRing(interactionSource, CofobTheme.metrics.radiusXs)
                    .drawBehind {
                        val line = 2.dp.toPx()
                        if (current) drawRect(colors.accent, Offset(0f, size.height - line), Size(size.width, line))
                    }
                    .heightIn(min = LocalMinimumInteractiveComponentSize.current),
                Alignment.Center,
            ) {
                Text(
                    file.name,
                    color = if (current) colors.textStrong else colors.textMuted,
                    style = codeStyle(CofobTheme.metrics.fontXs.small, CfConstants.fontWeightSemibold),
                )
            }
        }
    }
}

@Composable
private fun CodeLines(
    code: String,
    language: String?,
    lineNumbers: Boolean,
    marked: Set<Int>,
    highlight: CfCodeHighlighter?,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    var lines by remember { mutableStateOf<TextLayoutResult?>(null) }
    val style = codeStyle(metrics.fontSm.small)
    val text = highlightCode(code, remember(code, language, highlight) { highlight?.highlight(code, language) })
    Row(
        Modifier
            .fillMaxWidth()
            .background(colors.surfaceMuted.copy(alpha = 0.54f))
            .drawBehind {
                val layout = lines ?: return@drawBehind
                val top = metrics.space4.toPx()
                for (line in marked) {
                    if (line !in 1..layout.lineCount) continue
                    val start = Offset(0f, top + layout.getLineTop(line - 1))
                    val height = layout.getLineBottom(line - 1) - layout.getLineTop(line - 1)
                    drawRect(colors.accentSoft, start, Size(size.width, height))
                    drawRect(colors.accent, start, Size(3.dp.toPx(), height))
                }
            }
            .scrollsToTheSide()
            .padding(metrics.space4),
        Arrangement.spacedBy(metrics.space4),
    ) {
        if (lineNumbers) {
            val count = code.count { it == '\n' } + 1
            Text(
                (1..count).joinToString("\n") { it.toString().padStart(3) },
                Modifier.clearAndSetSemantics {},
                colors.textMuted,
                softWrap = false,
                style = style,
            )
        }
        SelectionContainer {
            Text(text, color = colors.text, softWrap = false, onTextLayout = { lines = it }, style = style)
        }
    }
}

@Composable
internal fun CodeCopyButton(value: String, labels: CfCopyLabels, resetAfter: Duration, name: String? = null) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val copier = rememberCopier(value, resetAfter) {}
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val shape = RoundedCornerShape(metrics.radiusSm)
    Box(
        Modifier
            .copySemantics(copier, labels.copied, labels.error)
            .semantics { name?.let { contentDescription = it } }
            .clickable(interactionSource, null, role = Role.Button, onClick = copier::copy)
            .minimumInteractiveComponentSize()
            .focusRing(interactionSource, metrics.radiusSm)
            .background(if (hovered || pressed) colors.surfaceRaised else Color.Transparent, shape)
            .border(1.dp, if (hovered || pressed) colors.border else Color.Transparent, shape)
            .padding(metrics.space2, metrics.space1),
    ) {
        Text(
            copier.pick(labels.copy, labels.copied, labels.error),
            color = copier.pick(colors.accent, colors.success, colors.danger),
            style = cfTextStyle(metrics.fontXs.small, CfConstants.fontWeightSemibold),
        )
    }
}

/** Style of code: the same height for each line, and no kerning. */
@Composable
internal fun codeStyle(size: TextUnit, weight: FontWeight = CfConstants.fontWeightNormal): TextStyle =
    cfTextStyle(size, weight, CofobTheme.metrics.lineHeightNormal + 0.1f).copy(fontFamily = FontFamily.Monospace)

/** Scrolls to the side by touch and, with the focus, by the arrow keys. */
@Composable
internal fun Modifier.scrollsToTheSide(): Modifier {
    val state = rememberScrollState()
    val scope = rememberCoroutineScope()
    val interactionSource = remember { MutableInteractionSource() }
    val step = with(LocalDensity.current) { 48.dp.toPx() }
    val scrolls by remember { derivedStateOf { state.maxValue in 1..<Int.MAX_VALUE } }
    return this
        .focusRing(interactionSource, CofobTheme.metrics.radiusXs)
        .onKeyEvent {
            val direction = when (it.key) {
                Key.DirectionRight -> 1
                Key.DirectionLeft -> -1
                else -> return@onKeyEvent false
            }
            if (it.type == KeyEventType.KeyDown) scope.launch { state.animateScrollBy(direction * step) }
            true
        }
        .focusable(scrolls, interactionSource)
        .horizontalScroll(state)
}
