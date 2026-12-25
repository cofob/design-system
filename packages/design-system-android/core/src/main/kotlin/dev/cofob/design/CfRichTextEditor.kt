package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreInterceptKeyBeforeSoftKeyboard
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.ParagraphStyle
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextIndent
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.takeOrElse
import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfConstants
import dev.cofob.design.tokens.CfMetrics

/** Texts of a [CfRichTextEditor]. */
@Immutable
public class CfRichTextEditorLabels(
    public val toolbar: String,
    public val undo: String,
    public val redo: String,
    public val heading: String,
    public val paragraph: String,
    public val headingLevel: (Int) -> String,
    public val bold: String,
    public val italic: String,
    public val code: String,
    public val link: String,
    public val bulletList: String,
    public val orderedList: String,
    public val url: String,
    public val apply: String,
    public val remove: String,
    public val open: String,
    public val invalidUrl: String,
)

@Composable
public fun cfRichTextEditorLabels(
    toolbar: String = stringResource(R.string.cf_rich_text_toolbar),
    undo: String = stringResource(R.string.cf_rich_text_undo),
    redo: String = stringResource(R.string.cf_rich_text_redo),
    heading: String = stringResource(R.string.cf_rich_text_heading),
    paragraph: String = stringResource(R.string.cf_rich_text_paragraph),
    headingLevel: (Int) -> String = LocalResources.current.let { { level -> it.getString(R.string.cf_rich_text_heading_level, level) } },
    bold: String = stringResource(R.string.cf_rich_text_bold),
    italic: String = stringResource(R.string.cf_rich_text_italic),
    code: String = stringResource(R.string.cf_rich_text_code),
    link: String = stringResource(R.string.cf_rich_text_link),
    bulletList: String = stringResource(R.string.cf_rich_text_bullet_list),
    orderedList: String = stringResource(R.string.cf_rich_text_ordered_list),
    url: String = stringResource(R.string.cf_rich_text_url),
    apply: String = stringResource(R.string.cf_rich_text_apply),
    remove: String = stringResource(R.string.cf_rich_text_remove),
    open: String = stringResource(R.string.cf_rich_text_open),
    invalidUrl: String = stringResource(R.string.cf_rich_text_invalid_url),
): CfRichTextEditorLabels = CfRichTextEditorLabels(
    toolbar, undo, redo, heading, paragraph, headingLevel, bold, italic, code, link, bulletList, orderedList, url, apply, remove, open, invalidUrl,
)

/**
 * Text input with headings, lists, links, bold, italic, and code. For text without formats, use `CfTextarea`.
 *
 * Keys: Ctrl+B, Ctrl+I, Ctrl+E for code, Ctrl+K for a link, Ctrl+Shift+7 and Ctrl+Shift+8 for lists, Ctrl+Z, and
 * Ctrl+Shift+Z. `# `, `- `, and `1. ` at the start of a line make a heading and lists. Backspace at the start of such a line
 * makes it a paragraph again.
 *
 * @param error replaces [hint].
 * @param maxLength the editor takes no more characters than this.
 * @param minHeight without it, [size] sets the height.
 * @param maxHeight with more text, the editor scrolls.
 * @param toolbar the tools of [CfRichTextToolbarScope]. null hides the toolbar.
 */
@Composable
public fun CfRichTextEditor(
    state: CfRichTextState,
    label: String,
    modifier: Modifier = Modifier,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    maxLength: Int? = null,
    minHeight: Dp = Dp.Unspecified,
    maxHeight: Dp = Dp.Unspecified,
    labels: CfRichTextEditorLabels = cfRichTextEditorLabels(),
    toolbar: (@Composable CfRichTextToolbarScope.() -> Unit)? = { AllTools() },
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val active = enabled && LocalGroupEnabled.current
    val interactionSource = remember { MutableInteractionSource() }
    var editsLink by remember { mutableStateOf(false) }
    val canEdit = active && !readOnly
    val count = maxLength?.let { characterCount(state.field, it) }
    FieldParts(label, size, required, hint, error, count, modifier.fillMaxWidth()) {
        Column(Modifier.editorFrame(interactionSource, active, error != null)) {
            if (toolbar != null && !readOnly) {
                FlowRow(
                    Modifier
                        .fillMaxWidth()
                        .padding(metrics.space1)
                        .semantics {
                            isTraversalGroup = true
                            contentDescription = labels.toolbar
                        },
                    itemVerticalAlignment = Alignment.CenterVertically,
                ) {
                    CfRichTextToolbarScope(state, labels, active) { editsLink = true }.toolbar()
                }
                HorizontalDivider(color = colors.border)
            }
            EditorField(
                state = state,
                label = label,
                size = size,
                enabled = active,
                readOnly = readOnly,
                placeholder = placeholder,
                error = error,
                maxLength = maxLength,
                interactionSource = interactionSource,
                modifier = Modifier
                    .heightIn(minHeight.takeOrElse { editorHeight(size) }, maxHeight)
                    // Some software keyboards have an own Ctrl+Z that does not know the formats.
                    .onPreInterceptKeyBeforeSoftKeyboard { canEdit && state.onShortcut(it) { editsLink = true } }
                    .onPreviewKeyEvent { canEdit && (state.onBackspaceKey(it) || state.onShortcut(it) { editsLink = true }) },
            )
        }
    }
    if (editsLink) LinkDialog(state, labels) { editsLink = false }
}

@Composable
@ReadOnlyComposable
private fun editorHeight(size: CfSize): Dp = when (size) {
    CfSize.Sm -> 96.dp
    CfSize.Md -> 160.dp
    CfSize.Lg -> 224.dp
} * CofobTheme.metrics.densityScale

@Composable
private fun Modifier.editorFrame(interactionSource: InteractionSource, enabled: Boolean, invalid: Boolean): Modifier {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val cofob = CofobTheme.style == CfStyle.Cofob
    val focused by interactionSource.collectIsFocusedAsState()
    val radius = if (cofob) metrics.radiusMd else 4.dp
    val shape = RoundedCornerShape(radius)
    val material = MaterialTheme.colorScheme
    val border = when {
        invalid -> colors.danger
        cofob -> colors.borderStrong
        focused -> material.primary
        else -> material.outline
    }
    val background = if (enabled) colors.surfaceRaised else colors.surfaceMuted
    return fillMaxWidth()
        .then(if (cofob) Modifier.focusRing(interactionSource, radius).background(background, shape) else Modifier)
        .alpha(if (enabled) 1f else 0.7f)
        .border(if (focused && !cofob) 2.dp else 1.dp, border, shape)
        .clip(shape)
}

@Composable
private fun EditorField(
    state: CfRichTextState,
    label: String,
    size: CfSize,
    enabled: Boolean,
    readOnly: Boolean,
    placeholder: String?,
    error: String?,
    maxLength: Int?,
    interactionSource: MutableInteractionSource,
    modifier: Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val font = when (size) {
        CfSize.Sm -> metrics.fontSm
        CfSize.Md -> metrics.fontMd
        CfSize.Lg -> metrics.fontLg
    }
    val style = cfTextStyle(font.small, lineHeight = 1.75f).copy(color = colors.text)
    val link = cfLinkStyles().style ?: SpanStyle()
    val formats = remember(metrics, colors, style, link) { RichTextStyles(metrics, colors, style, link) }
    val scroll = rememberScrollState()
    var layout by remember { mutableStateOf<(() -> TextLayoutResult?)?>(null) }
    val measurer = rememberTextMeasurer()
    val input = remember(state, maxLength) { InputTransformation { state.onInput(this, maxLength) } }
    val output = remember(state, formats) { OutputTransformation { formats.apply(state.document, this) } }
    BasicTextField(
        state.field,
        modifier.fillMaxWidth().semantics {
            contentDescription = label
            error?.let { error(it) }
        },
        enabled = enabled,
        readOnly = readOnly,
        inputTransformation = input,
        textStyle = style,
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        interactionSource = interactionSource,
        cursorBrush = SolidColor(colors.accent),
        outputTransformation = output,
        onTextLayout = { layout = it },
        scrollState = scroll,
        decorator = { field ->
            Box(Modifier.padding(horizontal = metrics.space3, vertical = if (size == CfSize.Sm) metrics.space2 else metrics.space3)) {
                if (placeholder != null && state.text.isEmpty() && state.blockType == CfRichTextBlockType.Paragraph) {
                    Text(placeholder, Modifier.clearAndSetSemantics {}, colors.textSubtle, style = style)
                }
                Box(
                    Modifier.drawWithContent {
                        val markers = layout?.invoke()
                        if (markers != null) clipRect { translate(top = -scroll.value.toFloat()) { formats.drawMarkers(this, state.document, markers, measurer) } }
                        drawContent()
                    },
                ) { field() }
            }
        },
    )
}

/** A paragraph without a character has no row. */
private const val EMPTY_LINE = "\u200B"

/** The look of the formats in the editor. */
private class RichTextStyles(
    private val metrics: CfMetrics,
    private val colors: CfColors,
    private val text: TextStyle,
    private val link: SpanStyle,
) {
    private val indent = 1.5.em

    fun apply(document: RichTextDocument, buffer: TextFieldBuffer) {
        if (document.text.length != buffer.length) return
        document.forEachLine { start, end, line ->
            if (line.type == CfRichTextBlockType.Heading && start < end) buffer.addStyle(heading(line.level), start, end)
        }
        document.forEachRun(0, document.text.length) { start, end, style ->
            if (style != CharStyle()) buffer.addStyle(span(style), start, end)
        }
        if (document.lines.any { it.isList }) indentLists(document, buffer)
    }

    /** Each line is a paragraph with its own indent. A line break at the end of a paragraph would be an additional row. */
    private fun indentLists(document: RichTextDocument, buffer: TextFieldBuffer) {
        document.forEachLine { start, end, line ->
            if (end < document.text.length) buffer.replace(end, end + 1, " ") else if (start == end) buffer.append(EMPTY_LINE)
            val style = if (line.isList) ParagraphStyle(textIndent = TextIndent(indent, indent)) else ParagraphStyle()
            buffer.addStyle(style, start, minOf(end + 1, buffer.length))
        }
    }

    private fun heading(level: Int) = SpanStyle(
        color = colors.textStrong,
        fontSize = when (level) {
            1 -> metrics.font2xl.small
            2 -> metrics.fontXl.small
            3 -> metrics.fontLg.small
            else -> metrics.fontMd.small
        },
        fontWeight = CfConstants.fontWeightSemibold,
    )

    private fun span(style: CharStyle): SpanStyle {
        var span = if (style.link == null) SpanStyle() else link.copy(textDecoration = TextDecoration.Underline)
        if (style.bold) span = span.merge(SpanStyle(fontWeight = CfConstants.fontWeightBold))
        if (style.italic) span = span.merge(SpanStyle(fontStyle = FontStyle.Italic))
        if (style.code) span = span.merge(SpanStyle(fontFamily = FontFamily.Monospace, fontSize = 0.9.em, background = colors.surfaceMuted))
        return span
    }

    /** The bullets and the numbers are not a part of the text. */
    fun drawMarkers(scope: DrawScope, document: RichTextDocument, layout: TextLayoutResult, measurer: TextMeasurer) = with(scope) {
        var number = 0
        val width = text.fontSize.toPx() * indent.value
        val rtl = layoutDirection == LayoutDirection.Rtl
        document.forEachLine { start, _, line ->
            number = if (line.type == CfRichTextBlockType.OrderedList) number + 1 else 0
            if (!line.isList || start > layout.layoutInput.text.length) return@forEachLine
            val row = layout.getLineForOffset(start)
            val baseline = layout.getLineBaseline(row)
            if (number > 0) {
                val marker = measurer.measure("$number.", text.copy(color = colors.textMuted))
                val x = if (rtl) size.width - width + 4.dp.toPx() else width - marker.size.width - 4.dp.toPx()
                drawText(marker, topLeft = Offset(x, baseline - marker.firstBaseline))
            } else {
                val x = if (rtl) size.width - width / 2 else width / 2
                drawCircle(colors.textMuted, 2.5.dp.toPx(), Offset(x, baseline - text.fontSize.toPx() * 0.3f))
            }
        }
    }
}

private fun CfRichTextState.onBackspaceKey(event: KeyEvent): Boolean =
    event.type == KeyEventType.KeyDown && event.key == Key.Backspace && !event.isCtrlPressed && onBackspace()

private fun CfRichTextState.onShortcut(event: KeyEvent, onLink: () -> Unit): Boolean {
    if (event.type != KeyEventType.KeyDown || !event.isCtrlPressed || event.isAltPressed) return false
    when (event.key) {
        Key.Z if event.isShiftPressed -> redo()
        Key.Z -> undo()
        Key.Y -> redo()
        Key.B -> toggle(CfRichTextFormat.Bold)
        Key.I -> toggle(CfRichTextFormat.Italic)
        Key.E -> toggle(CfRichTextFormat.Code)
        Key.K -> onLink()
        Key.Seven if event.isShiftPressed -> toggleBlockType(CfRichTextBlockType.OrderedList)
        Key.Eight if event.isShiftPressed -> toggleBlockType(CfRichTextBlockType.BulletList)
        else -> return false
    }
    return true
}

internal fun CfRichTextState.toggleBlockType(type: CfRichTextBlockType) =
    setBlockType(if (blockType == type) CfRichTextBlockType.Paragraph else type)

@Composable
private fun LinkDialog(state: CfRichTextState, labels: CfRichTextEditorLabels, onClose: () -> Unit) {
    val old = remember { state.link }
    val url = rememberTextFieldState(old.orEmpty())
    var invalid by remember { mutableStateOf(false) }
    val focus = remember { FocusRequester() }
    fun apply() {
        val address = normalizedUrl(url.text.toString().trim())
        invalid = !state.allowsLink(address)
        if (invalid) return
        state.setLink(address)
        onClose()
    }
    CfDialog(
        onClose,
        labels.link,
        size = CfSize.Sm,
        footer = {
            if (old != null) {
                val opener = LocalUriHandler.current
                CfButton({ opener.open(old) }, variant = CfButtonVariant.Secondary) { Text(labels.open) }
                CfButton(
                    {
                        state.setLink(null)
                        onClose()
                    },
                    variant = CfButtonVariant.Secondary,
                ) { Text(labels.remove) }
            }
            CfButton(::apply) { Text(labels.apply) }
        },
    ) {
        CfTextField(
            url,
            Modifier.focusRequester(focus),
            label = labels.url,
            error = if (invalid) labels.invalidUrl else null,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Done),
            onKeyboardAction = { apply() },
        )
    }
    LaunchedEffect(Unit) { focus.requestFocus() }
}

/** Adds `https://` to an address without a scheme, for example `example.com`. */
private fun normalizedUrl(url: String) = when {
    url.isEmpty() || ':' in url || url.first() in "/#?" -> url
    '@' in url -> "mailto:$url"
    else -> "https://$url"
}

private fun UriHandler.open(url: String) {
    try {
        openUri(url)
    } catch (_: IllegalArgumentException) {
        // No application opens this address.
    }
}
