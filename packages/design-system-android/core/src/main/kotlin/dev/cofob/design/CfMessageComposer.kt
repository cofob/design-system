package dev.cofob.design

import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.content.ReceiveContentListener
import androidx.compose.foundation.content.TransferableContent
import androidx.compose.foundation.content.consume
import androidx.compose.foundation.content.contentReceiver
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.relocation.bringIntoView
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

/**
 * Item of [CfMessageSuggestions].
 *
 * @param text the text for the message. Without it, the sign and the label.
 */
@Immutable
public class CfMessageSuggestion(
    public val id: String,
    public val label: String,
    public val description: String? = null,
    public val text: String? = null,
    public val leading: (@Composable () -> Unit)? = null,
)

/**
 * List that opens while a person types a word that starts with a sign.
 *
 * @param sign such as @ for people.
 * @param label name of the list for screen readers.
 * @param search gets the word without the sign.
 */
@Immutable
public class CfMessageSuggestions(
    public val sign: String,
    public val label: String,
    public val search: suspend (String) -> List<CfMessageSuggestion>,
)

/**
 * Field for a message with a send button. Enter on a hardware keyboard sends the message, and Shift and Enter start a new
 * line.
 *
 * @param onSend gets the text. True clears the field, false keeps the text. The button shows a spinner while it runs.
 * @param allowEmpty a message without text is possible, for example with files.
 * @param pending shows a spinner in the button and blocks the field.
 * @param header content above the text, such as a [CfMessageQuote] or a [CfAttachmentList].
 * @param actions buttons next to the send button.
 * @param onFiles receives files that the person pastes or drops, and pictures from the keyboard.
 * @param focusRequester moves the focus to the text, for example after the start of an answer.
 * @param formatting shortcuts for bold, italic, strikethrough, and code add Markdown marks to the text.
 * @param resultsLabel text with the number of suggestions for screen readers.
 */
@Composable
public fun CfMessageComposer(
    onSend: suspend (String) -> Boolean,
    modifier: Modifier = Modifier,
    state: TextFieldState = rememberTextFieldState(),
    label: String = stringResource(R.string.cf_message),
    placeholder: String = label,
    sendLabel: String = stringResource(R.string.cf_send),
    enabled: Boolean = true,
    allowEmpty: Boolean = false,
    pending: Boolean = false,
    error: String? = null,
    header: (@Composable () -> Unit)? = null,
    actions: (@Composable RowScope.() -> Unit)? = null,
    onFiles: ((List<Uri>) -> Unit)? = null,
    formatting: Boolean = false,
    suggestions: List<CfMessageSuggestions> = emptyList(),
    resultsLabel: ((Int) -> String)? = null,
    inputTransformation: InputTransformation? = null,
    focusRequester: FocusRequester = remember { FocusRequester() },
) {
    val metrics = CofobTheme.metrics
    val scope = rememberCoroutineScope()
    var sending by remember { mutableStateOf(false) }
    val busy = pending || sending
    val canSend = enabled && !busy && (allowEmpty || state.text.isNotBlank())
    val send = {
        if (canSend) {
            scope.launch {
                sending = true
                val sent = try {
                    onSend(state.text.trim().toString())
                } finally {
                    sending = false
                }
                if (sent) state.clearText()
            }
        }
    }
    val found = rememberSuggestions(state, suggestions)
    val interactionSource = remember { MutableInteractionSource() }
    val focused by interactionSource.collectIsFocusedAsState()
    val keys = Modifier.onPreviewKeyEvent { event ->
        when {
            event.type != KeyEventType.KeyDown -> false
            focused && found.onKey(event) -> true
            formatting && toggleMark(state, event) -> true
            event.key != Key.Enter || event.isShiftPressed || event.nativeKeyEvent.isFromSoftKeyboard -> false
            else -> {
                send()
                true
            }
        }
    }
    val receiver = remember { mutableStateOf(false) }
    Column(modifier.widthIn(max = 704.dp).fillMaxWidth(), Arrangement.spacedBy(metrics.space1_5)) {
        Column(Modifier.composerFrame(interactionSource, enabled, error != null, receiver.value)) {
            header?.let { Box(Modifier.padding(bottom = metrics.space1)) { it() } }
            Row(verticalAlignment = Alignment.Bottom) {
                ComposerField(
                    state,
                    Modifier
                        .weight(1f)
                        .focusRequester(focusRequester)
                        .then(keys)
                        .then(if (onFiles != null && enabled) Modifier.receiveFiles(receiver, onFiles) else Modifier)
                        .semantics {
                            contentDescription = label
                            error?.let { error(it) }
                        },
                    placeholder,
                    enabled,
                    readOnly = busy,
                    interactionSource,
                    inputTransformation,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(metrics.space1), verticalAlignment = Alignment.CenterVertically) {
                    actions?.invoke(this)
                    CfIconButton(send, sendLabel, variant = CfButtonVariant.Primary, enabled = canSend || busy, loading = busy) {
                        Icon(CfIcons.ArrowUp, contentDescription = null)
                    }
                }
            }
            if (focused) found.Popup()
            if (suggestions.isNotEmpty()) {
                val resources = LocalResources.current
                val count = found.items.size
                Box(
                    Modifier.size(0.dp).requiredSize(1.dp).semantics {
                        liveRegion = LiveRegionMode.Polite
                        contentDescription = when {
                            count == 0 -> ""
                            resultsLabel != null -> resultsLabel(count)
                            else -> resources.getQuantityString(R.plurals.cf_suggestions, count, count)
                        }
                    },
                )
            }
        }
        error?.let { ErrorText(it) }
    }
}

@Composable
private fun Modifier.composerFrame(interactionSource: InteractionSource, enabled: Boolean, invalid: Boolean, dragging: Boolean): Modifier {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val cofob = CofobTheme.style == CfStyle.Cofob
    val radius = if (cofob) metrics.radiusXl else 28.dp
    val shape = RoundedCornerShape(radius)
    val background = when {
        dragging -> colors.accentSoft
        !enabled -> colors.surfaceMuted
        cofob -> colors.surfaceRaised
        else -> MaterialTheme.colorScheme.surfaceContainerHigh
    }
    val border = when {
        invalid -> colors.danger
        dragging -> colors.accent
        cofob -> colors.borderStrong
        else -> Color.Transparent
    }
    return fillMaxWidth()
        .then(if (cofob) Modifier.focusRing(interactionSource, radius) else Modifier)
        .background(background, shape)
        .border(1.dp, border, shape)
        .padding(metrics.space1)
}

@Composable
private fun ComposerField(
    state: TextFieldState,
    modifier: Modifier,
    placeholder: String,
    enabled: Boolean,
    readOnly: Boolean,
    interactionSource: MutableInteractionSource,
    inputTransformation: InputTransformation?,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val textStyle = cfTextStyle(metrics.fontMd.small).copy(color = colors.text)
    BasicTextField(
        state,
        modifier.heightIn(min = LocalMinimumInteractiveComponentSize.current, max = 192.dp * metrics.densityScale),
        enabled,
        readOnly,
        inputTransformation,
        textStyle,
        KeyboardOptions(KeyboardCapitalization.Sentences),
        interactionSource = interactionSource,
        cursorBrush = SolidColor(colors.text),
        decorator = { input ->
            Box(
                Modifier.alpha(if (enabled) 1f else 0.7f).padding(metrics.space3, metrics.space2),
                Alignment.CenterStart,
            ) {
                if (state.text.isEmpty()) Text(placeholder, color = colors.textSubtle, style = textStyle.copy(color = colors.textSubtle))
                input()
            }
        },
    )
}

private val android.view.KeyEvent.isFromSoftKeyboard: Boolean
    get() = flags and android.view.KeyEvent.FLAG_SOFT_KEYBOARD != 0

/** Files from the clipboard, the keyboard, or a drop. The text of a paste stays in the field. */
@OptIn(ExperimentalFoundationApi::class)
private fun Modifier.receiveFiles(dragging: MutableState<Boolean>, onFiles: (List<Uri>) -> Unit): Modifier =
    contentReceiver(
        object : ReceiveContentListener {
            override fun onDragEnter() {
                dragging.value = true
            }

            override fun onDragExit() {
                dragging.value = false
            }

            override fun onDragEnd() {
                dragging.value = false
            }

            override fun onReceive(transferableContent: TransferableContent): TransferableContent? {
                dragging.value = false
                val files = mutableListOf<Uri>()
                val rest = transferableContent.consume { item -> item.uri?.let { files.add(it) } ?: false }
                if (files.isNotEmpty()) onFiles(files)
                return rest
            }
        },
    )

/** Handles a shortcut for a Markdown mark. */
private fun toggleMark(state: TextFieldState, event: KeyEvent): Boolean {
    if (!event.isCtrlPressed || event.isAltPressed) return false
    val mark = when (event.key to event.isShiftPressed) {
        Key.B to false -> "**"
        Key.I to false -> "*"
        Key.X to true -> "~~"
        Key.M to true -> "`"
        else -> return false
    }
    state.toggleTextMark(mark)
    return true
}

/**
 * Adds a Markdown mark such as `**` on both sides of the selection, or removes it. For a button or a menu next to a
 * [CfMessageComposer].
 */
public fun TextFieldState.toggleTextMark(mark: String) {
    val value = text
    var start = selection.min
    var end = selection.max
    // A mark next to a space has no effect in Markdown.
    while (start < end && value[start].isWhitespace()) start++
    while (end > start && value[end - 1].isWhitespace()) end--
    val symbol = mark[0]

    /** Number of the same symbols without a gap, so that `*` does not remove a part of `**`. */
    fun run(from: Int, step: Int): Int {
        var count = 0
        while (value.getOrNull(from + count * step) == symbol) count++
        return count
    }

    fun has(count: Int) = if (symbol == '*') count == 3 || count == mark.length else count >= mark.length
    val content = value.substring(start, end)
    if (has(run(start - 1, -1)) && has(run(end, 1))) {
        edit {
            replace(start - mark.length, end + mark.length, content)
            selection = TextRange(start - mark.length, end - mark.length)
        }
    } else {
        edit {
            replace(start, end, mark + content + mark)
            selection = TextRange(start + mark.length, end + mark.length)
        }
    }
}

internal class SuggestionQuery(val sign: String, val query: String, val start: Int)

/** The word before the cursor that starts with one of the signs. */
internal fun findSuggestionQuery(text: String, signs: List<String>): SuggestionQuery? {
    val word = text.takeLastWhile { !it.isWhitespace() }
    val sign = signs.find { it.isNotEmpty() && word.startsWith(it) } ?: return null
    return SuggestionQuery(sign, word.substring(sign.length), text.length - word.length)
}

@Composable
private fun rememberSuggestions(state: TextFieldState, suggestions: List<CfMessageSuggestions>): Suggestions {
    val current by rememberUpdatedState(suggestions)
    val found = remember(state) { Suggestions(state) }
    LaunchedEffect(found) {
        snapshotFlow {
            val query = if (state.selection.collapsed) {
                findSuggestionQuery(state.text.take(state.selection.start).toString(), current.map { it.sign })
            } else {
                null
            }
            query?.let { Triple(it.sign, it.query, it.start) }
        }.collectLatest { word ->
            val list = current.find { it.sign == word?.first }
            if (word == null || list == null) {
                found.close()
            } else {
                found.show(list, word.third, list.search(word.second))
            }
        }
    }
    return found
}

/** The open list of suggestions. The field keeps the focus. */
@Stable
private class Suggestions(private val state: TextFieldState) {
    var items: List<CfMessageSuggestion> by mutableStateOf(emptyList())
        private set
    private var list: CfMessageSuggestions? = null
    private var start = 0
    private var active by mutableIntStateOf(0)

    fun show(list: CfMessageSuggestions, start: Int, items: List<CfMessageSuggestion>) {
        this.list = list
        this.start = start
        this.items = items
        active = 0
    }

    fun close() {
        items = emptyList()
    }

    fun onKey(event: KeyEvent): Boolean {
        if (items.isEmpty() || event.isCtrlPressed || event.isAltPressed || event.isShiftPressed) return false
        when (event.key) {
            Key.DirectionDown -> active = (active + 1) % items.size
            Key.DirectionUp -> active = (active + items.size - 1) % items.size
            Key.Enter, Key.Tab -> choose(items[active])
            Key.Escape -> close()
            else -> return false
        }
        return true
    }

    private fun choose(item: CfMessageSuggestion) {
        val text = item.text ?: (list?.sign.orEmpty() + item.label)
        close()
        state.edit { replace(start, selection.max, "$text ") }
    }

    @Composable
    fun Popup() {
        if (items.isEmpty()) return
        val colors = CofobTheme.colors
        val metrics = CofobTheme.metrics
        val label = list?.label.orEmpty()
        Popup(rememberFloatingPosition(CfPlacement.Top), ::close, PopupProperties(focusable = false)) {
            Surface(
                Modifier.semantics { paneTitle = label },
                RoundedCornerShape(metrics.radiusLg),
                colors.surfaceRaised,
                colors.text,
                shadowElevation = 8.dp,
                border = BorderStroke(1.dp, colors.border),
            ) {
                Column(
                    Modifier
                        .widthIn(min = 192.dp, max = 384.dp)
                        .width(IntrinsicSize.Max)
                        .heightIn(max = 256.dp)
                        .verticalScroll(rememberScrollState())
                        .padding(vertical = metrics.space1),
                ) {
                    items.forEachIndexed { index, item ->
                        val requester = remember { BringIntoViewRequester() }
                        LaunchedEffect(active) { if (index == active) requester.bringIntoView() }
                        val props = MenuOptionProps(
                            label = item.label,
                            description = item.description,
                            icon = item.leading,
                            enabled = true,
                            selected = index == active,
                            showCheck = false,
                            size = CfSize.Md,
                            onClick = { choose(item) },
                        )
                        CofobTheme.style.renderers.MenuOption(props, Modifier.bringIntoViewRequester(requester).semantics { selected = props.selected })
                    }
                }
            }
        }
    }
}
