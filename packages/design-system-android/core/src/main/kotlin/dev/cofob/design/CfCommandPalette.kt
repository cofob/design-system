package dev.cofob.design

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.contextmenu.builder.item
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.AlertDialogDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import dev.cofob.design.tokens.CfConstants
import kotlinx.coroutines.CancellationException
import java.text.Normalizer
import kotlinx.coroutines.delay

/**
 * A command of a [CfCommandPalette].
 *
 * @param keywords more words for the search.
 * @param groups commands of the next page. A click opens the page.
 */
@Immutable
public class CfCommand(
    public val id: String,
    public val label: String,
    public val description: String? = null,
    public val icon: (@Composable () -> Unit)? = null,
    public val shortcut: String? = null,
    public val keywords: List<String> = emptyList(),
    public val enabled: Boolean = true,
    public val groups: List<CfCommandGroup> = emptyList(),
)

@Immutable
public class CfCommandGroup(
    public val id: String,
    public val label: String,
    public val commands: List<CfCommand>,
)

/**
 * Search for pages and actions of the app. It is open while it is in the composition. The back gesture goes to the page
 * before, and then closes the palette.
 *
 * @param search loads more groups for a text. They are not filtered again. A new text stops the search before.
 */
@Composable
public fun CfCommandPalette(
    onDismissRequest: () -> Unit,
    onSelect: (CfCommand) -> Unit,
    modifier: Modifier = Modifier,
    groups: List<CfCommandGroup> = emptyList(),
    label: String = stringResource(R.string.cf_command_palette),
    placeholder: String = stringResource(R.string.cf_commands_search),
    emptyLabel: String = stringResource(R.string.cf_commands_empty),
    loadingLabel: String = stringResource(R.string.cf_commands_loading),
    errorLabel: String = stringResource(R.string.cf_commands_error),
    closeLabel: String = stringResource(R.string.cf_close_palette),
    backLabel: String = stringResource(R.string.cf_back),
    search: (suspend (String) -> List<CfCommandGroup>)? = null,
) {
    val state = rememberPaletteState()
    val query = state.query.text.toString()
    val page = state.pages.lastOrNull()
    val results = if (page == null) searchResults(query.trim(), search) else null
    val shown = filterCommands(page?.groups ?: groups, query) + results?.groups.orEmpty()
    val commands = shown.flatMap { it.commands }.filter { it.enabled }
    val run = { command: CfCommand ->
        when {
            command.groups.isNotEmpty() -> state.open(command)
            else -> {
                onSelect(command)
                onDismissRequest()
            }
        }
    }
    val status = when {
        results?.failed == true -> errorLabel
        results?.loading == true -> loadingLabel
        shown.isEmpty() && !(page == null && search != null && query.isBlank()) -> emptyLabel
        else -> null
    }
    PaletteSurface(onDismissRequest, label, modifier) {
        BackHandler(enabled = page != null) { state.back() }
        val keys = Modifier.onPreviewKeyEvent { event ->
            if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
            when (event.key) {
                Key.DirectionDown -> state.active = if (state.active < commands.lastIndex) state.active + 1 else 0
                Key.DirectionUp -> state.active = if (state.active > 0) state.active - 1 else commands.lastIndex
                Key.Enter, Key.NumPadEnter -> commands.getOrNull(state.active)?.let(run)
                Key.Backspace -> if (query.isEmpty() && page != null) state.back() else return@onPreviewKeyEvent false
                else -> return@onPreviewKeyEvent false
            }
            true
        }
        Row(
            Modifier.padding(CofobTheme.metrics.space2),
            Arrangement.spacedBy(CofobTheme.metrics.space2),
            Alignment.CenterVertically,
        ) {
            if (page != null) {
                CfIconButton(state::back, backLabel, variant = CfButtonVariant.Ghost) {
                    Icon(CfIcons.ArrowLeft, contentDescription = null, tint = CofobTheme.colors.textMuted)
                }
            }
            PaletteInput(state.query, page?.label ?: placeholder, keys.weight(1f)) { commands.getOrNull(state.active)?.let(run) }
            CfIconButton(onDismissRequest, closeLabel, variant = CfButtonVariant.Ghost) {
                Icon(CfIcons.X, contentDescription = null, tint = CofobTheme.colors.textMuted)
            }
        }
        HorizontalDivider(color = CofobTheme.colors.border)
        if (shown.isNotEmpty()) PaletteList(shown, commands.getOrNull(state.active), Modifier.weight(1f, fill = false), run)
        status?.let { PaletteStatus(it, small = shown.isNotEmpty()) }
    }
}

@Stable
private class PaletteState(val query: TextFieldState) {
    var pages by mutableStateOf(emptyList<CfCommand>())
    var active by mutableIntStateOf(0)

    fun open(command: CfCommand) {
        pages = pages + command
        query.clearText()
    }

    fun back() {
        pages = pages.dropLast(1)
        query.clearText()
    }
}

@Composable
private fun rememberPaletteState(): PaletteState {
    val query = rememberTextFieldState()
    val state = remember { PaletteState(query) }
    // The first command is active after each change.
    LaunchedEffect(state) { snapshotFlow { query.text.toString() to state.pages }.collect { state.active = 0 } }
    return state
}

private data class PaletteResults(
    val groups: List<CfCommandGroup> = emptyList(),
    val loading: Boolean = false,
    val failed: Boolean = false,
)

@Composable
private fun searchResults(query: String, search: (suspend (String) -> List<CfCommandGroup>)?): PaletteResults {
    var results by remember { mutableStateOf(PaletteResults()) }
    LaunchedEffect(query, search != null) {
        if (search == null || query.isEmpty()) {
            results = PaletteResults()
            return@LaunchedEffect
        }
        // The groups before stay until the next ones.
        results = results.copy(loading = true, failed = false)
        delay(200)
        results = try {
            PaletteResults(search(query))
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (@Suppress("TooGenericExceptionCaught") _: Exception) {
            PaletteResults(failed = true)
        }
    }
    return results
}

/** Each word of [query] is in the label, the description, or the keywords. */
internal fun filterCommands(groups: List<CfCommandGroup>, query: String): List<CfCommandGroup> {
    val words = searchKey(query).split(' ').filter { it.isNotEmpty() }
    return groups.mapNotNull { group ->
        val commands = group.commands.filter { command ->
            val text = searchKey((listOf(command.label, command.description.orEmpty()) + command.keywords).joinToString(" "))
            words.all { it in text }
        }
        if (commands.isEmpty()) null else CfCommandGroup(group.id, group.label, commands)
    }
}

/** Without accents and capital letters. */
private fun searchKey(text: String): String =
    Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}"), "").lowercase()

/** At the top of the screen, so that the list does not move the field and stays above the keyboard. */
@Composable
private fun PaletteSurface(
    onDismissRequest: () -> Unit,
    label: String,
    modifier: Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val cofob = CofobTheme.style == CfStyle.Cofob
    val properties = DialogProperties(
        usePlatformDefaultWidth = false,
        decorFitsSystemWindows = false,
        windowTitle = label,
        scrimAlpha = colors.overlay.alpha,
    )
    Dialog(onDismissRequest, properties) {
        val top = minOf(112.dp, LocalWindowInfo.current.containerDpSize.height * 0.12f)
        Box(
            Modifier
                .fillMaxSize()
                .pointerInput(Unit) { detectTapGestures { onDismissRequest() } }
                .safeDrawingPadding()
                .padding(start = 16.dp, end = 16.dp, top = if (isNarrow()) 16.dp else top, bottom = 16.dp),
            Alignment.TopCenter,
        ) {
            Surface(
                modifier
                    .widthIn(max = 576.dp)
                    .fillMaxWidth()
                    .heightIn(max = 480.dp)
                    // A tap on the palette does not close it.
                    .pointerInput(Unit) { detectTapGestures {} }
                    .semantics { paneTitle = label },
                shape = if (cofob) RoundedCornerShape(CofobTheme.metrics.radiusXl) else AlertDialogDefaults.shape,
                color = colors.surfaceRaised,
                contentColor = colors.text,
                border = if (cofob) BorderStroke(1.dp, colors.border) else null,
            ) { Column(content = content) }
        }
    }
}

@Composable
private fun PaletteInput(state: TextFieldState, placeholder: String, modifier: Modifier, onDone: () -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val focusRequester = remember { FocusRequester() }
    LaunchedEffect(Unit) { focusRequester.requestFocus() }
    val style = cfTextStyle(metrics.fontLg.small).copy(color = colors.textStrong)
    BasicTextField(
        state,
        modifier
            .focusRequester(focusRequester)
            .semantics { contentDescription = placeholder }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(horizontal = metrics.space3),
        textStyle = style,
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go),
        onKeyboardAction = { onDone() },
        lineLimits = TextFieldLineLimits.SingleLine,
        cursorBrush = SolidColor(colors.accent),
        decorator = { field ->
            Box(contentAlignment = Alignment.CenterStart) {
                if (state.text.isEmpty()) {
                    Text(placeholder, Modifier.clearAndSetSemantics {}, colors.textSubtle, maxLines = 1, style = style)
                }
                field()
            }
        },
    )
}

@Composable
private fun PaletteList(
    groups: List<CfCommandGroup>,
    active: CfCommand?,
    modifier: Modifier,
    onClick: (CfCommand) -> Unit,
) {
    val metrics = CofobTheme.metrics
    val list = rememberLazyListState()
    val rows = remember(groups) { groups.flatMap { group -> listOf(group) + group.commands } }
    LaunchedEffect(active, rows) {
        val index = rows.indexOf(active ?: return@LaunchedEffect)
        val visible = list.layoutInfo.visibleItemsInfo
        val whole = visible.any {
            it.index == index && it.offset >= 0 && it.offset + it.size <= list.layoutInfo.viewportEndOffset
        }
        // The label of the first group stays visible.
        if (!whole && index >= 0) list.animateScrollToItem(if (index == 1) 0 else index)
    }
    LazyColumn(modifier, list, PaddingValues(metrics.space2)) {
        groups.forEachIndexed { index, group ->
            item(contentType = "label") {
                Text(
                    group.label,
                    Modifier
                        .semantics { heading() }
                        .padding(top = if (index > 0) metrics.space2 else 0.dp)
                        .padding(horizontal = metrics.space3, vertical = metrics.space1_5),
                    CofobTheme.colors.textMuted,
                    style = cfTextStyle(metrics.fontXs.small, CfConstants.fontWeightSemibold),
                )
            }
            items(group.commands, contentType = { "command" }) { PaletteItem(it, it === active) { onClick(it) } }
        }
    }
}

@Composable
private fun PaletteItem(command: CfCommand, active: Boolean, onClick: () -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = active || interactionSource.isHighlighted()
    val shape = RoundedCornerShape(metrics.radiusMd)
    Row(
        Modifier
            .fillMaxWidth()
            .alpha(if (command.enabled) 1f else 0.55f)
            .clip(shape)
            .background(if (highlighted) colors.accentSoft else Color.Transparent)
            .clickable(interactionSource, clickIndication(), command.enabled, role = Role.Button, onClick = onClick)
            .semantics { selected = active }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(horizontal = metrics.space3, vertical = metrics.space2),
        Arrangement.spacedBy(metrics.space3),
        Alignment.CenterVertically,
    ) {
        command.icon?.let { IconBox(metrics.icon4, it) }
        Column(Modifier.weight(1f), Arrangement.spacedBy(2.dp)) {
            val color = if (highlighted) colors.textStrong else colors.text
            Text(command.label, color = color, fontWeight = CfConstants.fontWeightMedium)
            command.description?.let { Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small)) }
        }
        command.shortcut?.let { CfKbd(formatShortcut(it)) }
        if (command.groups.isNotEmpty()) {
            Icon(CfIcons.ChevronRight, contentDescription = null, Modifier.size(metrics.icon4), colors.textMuted)
        }
    }
}

@Composable
private fun PaletteStatus(text: String, small: Boolean) {
    val metrics = CofobTheme.metrics
    if (small) HorizontalDivider(color = CofobTheme.colors.border)
    Text(
        text,
        Modifier
            .fillMaxWidth()
            .semantics { liveRegion = LiveRegionMode.Polite }
            .padding(horizontal = metrics.space4, vertical = if (small) metrics.space3 else metrics.space8),
        CofobTheme.colors.textMuted,
        textAlign = TextAlign.Center,
    )
}
