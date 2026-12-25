package dev.cofob.design

import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.material3.ExposedDropdownMenuAnchorType
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay

/** Texts of the menu of a [CfCombobox] and names of its buttons. */
@Immutable
public class CfComboboxLabels(
    public val noResults: String,
    public val loading: String,
    public val loadError: String,
    public val clear: String,
    public val remove: (String) -> String,
)

@Composable
public fun cfComboboxLabels(
    noResults: String = stringResource(R.string.cf_no_results),
    loading: String = stringResource(R.string.cf_loading_options),
    loadError: String = stringResource(R.string.cf_loading_options_error),
    clear: String = stringResource(R.string.cf_clear),
    remove: (String) -> String = removeLabel(),
): CfComboboxLabels = CfComboboxLabels(noResults, loading, loadError, clear, remove)

@Composable
internal fun removeLabel(): (String) -> String {
    val resources = LocalResources.current
    return { resources.getString(R.string.cf_remove, it) }
}

/**
 * Field with a menu of options. The text in the field filters them.
 *
 * @param selected value of the selected option, or null.
 * @param inputState the text of the field.
 * @param clearable shows a button that removes the selection.
 * @param loadOptions finds the options for a text, for example on a server. It replaces [options], and the system
 * cancels it after a change of the text.
 * @param error replaces [hint].
 */
@Composable
public fun <T : Any> CfCombobox(
    options: List<CfOption<T>>,
    selected: T?,
    onSelectedChange: (T?) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    inputState: TextFieldState = rememberTextFieldState(),
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    clearable: Boolean = false,
    loadOptions: (suspend (String) -> List<CfOption<T>>)? = null,
    labels: CfComboboxLabels = cfComboboxLabels(),
) {
    var known by remember { mutableStateOf<CfOption<T>?>(null) }
    val option = options.firstOrNull { it.value == selected } ?: known?.takeIf { it.value == selected }
    ComboboxCore(
        options = options,
        selected = setOfNotNull(selected),
        selectedText = option?.label.orEmpty(),
        onSelect = {
            known = it
            onSelectedChange(it.value)
        },
        onClear = if (clearable && selected != null) ({ onSelectedChange(null) }) else null,
        chips = emptyList(),
        multiple = false,
        label = label,
        modifier = modifier,
        inputState = inputState,
        size = size,
        enabled = enabled,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error,
        loadOptions = loadOptions,
        labels = labels,
    )
}

/** A combobox for several values. Each one is a chip with a button that removes it. */
@Composable
public fun <T : Any> CfCombobox(
    options: List<CfOption<T>>,
    selected: Set<T>,
    onSelectedChange: (Set<T>) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    inputState: TextFieldState = rememberTextFieldState(),
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
    clearable: Boolean = false,
    loadOptions: (suspend (String) -> List<CfOption<T>>)? = null,
    labels: CfComboboxLabels = cfComboboxLabels(),
) {
    val known = remember { mutableStateMapOf<T, String>() }
    ComboboxCore(
        options = options,
        selected = selected,
        selectedText = "",
        onSelect = {
            known[it.value] = it.label
            onSelectedChange(if (it.value in selected) selected - it.value else selected + it.value)
        },
        onClear = if (clearable && selected.isNotEmpty()) ({ onSelectedChange(emptySet()) }) else null,
        chips = selected.map { value ->
            val text = options.firstOrNull { it.value == value }?.label ?: known[value] ?: value.toString()
            FieldChip(text, labels.remove(text)) { onSelectedChange(selected - value) }
        },
        multiple = true,
        label = label,
        modifier = modifier,
        inputState = inputState,
        size = size,
        enabled = enabled,
        required = required,
        placeholder = placeholder,
        hint = hint,
        error = error,
        loadOptions = loadOptions,
        labels = labels,
    )
}

@Composable
private fun <T : Any> ComboboxCore(
    options: List<CfOption<T>>,
    selected: Set<T>,
    selectedText: String,
    onSelect: (CfOption<T>) -> Unit,
    onClear: (() -> Unit)?,
    chips: List<FieldChip>,
    multiple: Boolean,
    label: String,
    modifier: Modifier,
    inputState: TextFieldState,
    size: CfSize,
    enabled: Boolean,
    required: Boolean,
    placeholder: String?,
    hint: String?,
    error: String?,
    loadOptions: (suspend (String) -> List<CfOption<T>>)?,
    labels: CfComboboxLabels,
) {
    val active = enabled && LocalGroupEnabled.current
    var expanded by remember { mutableStateOf(false) }
    var focused by remember { mutableStateOf(false) }
    // The text that the field shows for the selection. Another text is a search.
    var settled by remember { mutableStateOf(inputState.text.toString()) }
    val text = inputState.text.toString()
    val query = if (text == settled) "" else text

    LaunchedEffect(selectedText) {
        if (settled.isEmpty() || inputState.text.toString() == settled) {
            if (selectedText.isNotEmpty() || settled.isNotEmpty()) inputState.setTextAndPlaceCursorAtEnd(selectedText)
        }
        if (selectedText.isNotEmpty() || settled.isNotEmpty()) settled = selectedText
    }
    LaunchedEffect(text) { if (focused && query.isNotEmpty()) expanded = true }
    LaunchedEffect(expanded, focused) {
        // Without a selection, the search text disappears.
        if (!expanded && !focused && selectedText.isNotEmpty() && text != settled) {
            inputState.setTextAndPlaceCursorAtEnd(settled)
        }
    }

    val found = rememberOptions(options, loadOptions, query, expanded)
    val select = { option: CfOption<T> ->
        onSelect(option)
        settled = if (multiple) "" else option.label
        inputState.setTextAndPlaceCursorAtEnd(settled)
        if (!multiple) expanded = false
    }
    val removeLast = Modifier.onPreviewKeyEvent {
        val removes = it.key == Key.Backspace && it.type == KeyEventType.KeyDown && text.isEmpty() && chips.isNotEmpty()
        if (removes) chips.last().onRemove()
        removes
    }
    ExposedDropdownMenuBox(expanded, { expanded = it && active }, modifier) {
        FieldCore(
            state = inputState,
            modifier = Modifier
                .menuAnchor(ExposedDropdownMenuAnchorType.PrimaryEditable, active)
                .onFocusChanged { focused = it.hasFocus }
                .then(removeLast),
            label = label,
            size = size,
            enabled = active,
            required = required,
            placeholder = placeholder.takeIf { chips.isEmpty() },
            hint = hint,
            error = error,
            trailing = { MenuArrow(expanded) },
            actions = if (onClear != null && active) {
                listOf(
                    FieldAction(CfIcons.X, labels.clear) {
                        onClear()
                        settled = ""
                        inputState.clearText()
                        // A tap in the field opens the menu, and the button is in the field.
                        expanded = false
                    },
                )
            } else {
                emptyList()
            },
            chips = chips.map {
                FieldChip(it.label, it.removeLabel) {
                    it.onRemove()
                    expanded = false
                }
            },
            keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, imeAction = ImeAction.Done),
            onKeyboardAction = {
                val first = (found as? Found.Options)?.options?.firstOrNull { it.enabled }
                if (expanded && query.isNotEmpty() && first != null) select(first) else it()
            },
        )
        OptionMenu(expanded, { expanded = false }) {
            when (found) {
                is Found.Options -> if (found.options.isEmpty()) {
                    MenuMessage(labels.noResults)
                } else {
                    MenuOptions(found.options, { it.value in selected }, size, multiple, onSelect = select)
                }

                Found.Loading -> MenuMessage(labels.loading)

                Found.Error -> MenuMessage(labels.loadError)
            }
        }
    }
}

private sealed interface Found<out T> {
    class Options<T>(val options: List<CfOption<T>>) : Found<T>

    data object Loading : Found<Nothing>

    data object Error : Found<Nothing>
}

@Composable
private fun <T> rememberOptions(
    options: List<CfOption<T>>,
    loadOptions: (suspend (String) -> List<CfOption<T>>)?,
    query: String,
    expanded: Boolean,
): Found<T> {
    if (loadOptions == null) {
        return remember(options, query) {
            Found.Options(options.filter { it.label.contains(query.trim(), ignoreCase = true) })
        }
    }
    val load by rememberUpdatedState(loadOptions)
    val found by produceState<Found<T>>(Found.Loading, query, expanded) {
        if (!expanded) return@produceState
        value = Found.Loading
        delay(SEARCH_DELAY)
        value = try {
            Found.Options(load(query))
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (_: Exception) {
            Found.Error
        }
    }
    return found
}

private const val SEARCH_DELAY = 200L

@Composable
private fun MenuMessage(text: String) {
    val metrics = CofobTheme.metrics
    Text(
        text,
        Modifier
            .semantics { liveRegion = LiveRegionMode.Polite }
            .padding(horizontal = metrics.space4, vertical = metrics.space3),
        color = CofobTheme.colors.textMuted,
        style = cfTextStyle(metrics.fontSm.small),
    )
}
