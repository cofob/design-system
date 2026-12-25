package dev.cofob.design

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExposedDropdownMenu
import androidx.compose.material3.ExposedDropdownMenuAnchorType
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuBoxScope
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Field that opens a menu with options. One of them can be selected.
 *
 * @param selected value of the selected option, or null.
 * @param placeholder text of the field while nothing is selected.
 * @param error replaces [hint].
 */
@Composable
public fun <T : Any> CfSelect(
    options: List<CfOption<T>>,
    selected: T?,
    onSelectedChange: (T) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    required: Boolean = false,
    placeholder: String? = null,
    hint: String? = null,
    error: String? = null,
) {
    val active = enabled && LocalGroupEnabled.current
    var expanded by remember { mutableStateOf(false) }
    val text = options.firstOrNull { it.value == selected }?.label.orEmpty()
    ExposedDropdownMenuBox(expanded, { expanded = it && active }, modifier) {
        FieldCore(
            state = remember(text) { TextFieldState(text) },
            modifier = Modifier.menuAnchor(ExposedDropdownMenuAnchorType.PrimaryNotEditable, active),
            label = label,
            size = size,
            enabled = active,
            readOnly = true,
            required = required,
            placeholder = placeholder,
            hint = hint,
            error = error,
            trailing = { MenuArrow(expanded) },
        )
        val keys = rememberMenuKeys(options.map { it.label }, options.map { it.enabled })
        OptionMenu(expanded, { expanded = false }, keys.menu) {
            MenuOptions(options, { it.value == selected }, size, multiple = false, { with(keys) { Modifier.entry(it) } }) {
                onSelectedChange(it.value)
                expanded = false
            }
        }
    }
}

@Composable
internal fun MenuArrow(expanded: Boolean) {
    val rotation by animateFloatAsState(if (expanded) 180f else 0f, tween(CfConstants.durationFast), label = "arrow")
    Icon(
        CfIcons.ChevronDown,
        contentDescription = null,
        Modifier.size(CofobTheme.metrics.icon4).rotate(rotation),
        CofobTheme.colors.textMuted,
    )
}

/** The menu of Material with the surface of the current style. */
@Composable
internal fun ExposedDropdownMenuBoxScope.OptionMenu(
    expanded: Boolean,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    if (CofobTheme.style == CfStyle.Cofob) {
        ExposedDropdownMenu(
            expanded,
            onDismiss,
            modifier,
            shape = RoundedCornerShape(CofobTheme.metrics.radiusLg),
            containerColor = colors.surfaceRaised,
            tonalElevation = 0.dp,
            shadowElevation = 8.dp,
            border = BorderStroke(1.dp, colors.border),
            content = content,
        )
    } else {
        ExposedDropdownMenu(expanded, onDismiss, modifier, containerColor = colors.surface, content = content)
    }
}

/** The options of a menu with the titles of their groups. */
@Composable
internal fun <T> MenuOptions(
    options: List<CfOption<T>>,
    isSelected: (CfOption<T>) -> Boolean,
    size: CfSize,
    multiple: Boolean,
    entry: (Int) -> Modifier = { Modifier },
    onSelect: (CfOption<T>) -> Unit,
) {
    options.forEachIndexed { index, option ->
        if (option.group != null && option.group != options.getOrNull(index - 1)?.group) MenuGroupLabel(option.group)
        val props = MenuOptionProps(
            label = option.label,
            description = option.description,
            icon = option.icon,
            enabled = option.enabled,
            selected = isSelected(option),
            showCheck = multiple,
            size = size,
            onClick = { onSelect(option) },
        )
        CofobTheme.style.renderers.MenuOption(props, entry(index).semantics { selected = props.selected })
    }
}

@Composable
private fun MenuGroupLabel(text: String) {
    val metrics = CofobTheme.metrics
    Text(
        text,
        Modifier
            .semantics { heading() }
            .padding(horizontal = metrics.space4, vertical = metrics.space1_5),
        color = CofobTheme.colors.textMuted,
        style = cfTextStyle(metrics.fontXs.small, CfConstants.fontWeightSemibold),
    )
}

internal class MenuOptionProps(
    val label: String,
    val description: String?,
    val icon: (@Composable () -> Unit)?,
    val enabled: Boolean,
    val selected: Boolean,
    /** Shows a check mark at a selected option. */
    val showCheck: Boolean,
    val size: CfSize,
    val onClick: () -> Unit,
)

@Composable
internal fun CofobMenuOption(props: MenuOptionProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val focused by interactionSource.collectIsFocusedAsState()
    val highlighted = hovered || pressed || focused
    val content = when {
        props.selected -> colors.accent
        highlighted -> colors.textStrong
        else -> colors.text
    }
    Row(
        modifier
            .fillMaxWidth()
            .padding(horizontal = metrics.space1)
            .alpha(if (props.enabled) 1f else 0.5f)
            .background(if (highlighted) colors.accentSoft else Color.Transparent, RoundedCornerShape(metrics.radiusMd))
            .clickable(interactionSource, null, props.enabled, onClick = props.onClick)
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(horizontal = metrics.space3, vertical = metrics.controlPaddingBlockSm),
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        val weight = if (props.selected) CfConstants.fontWeightSemibold else CfConstants.fontWeightNormal
        CompositionLocalProvider(
            LocalContentColor provides content,
            LocalTextStyle provides cfTextStyle(controlFontSize(props.size), weight),
        ) {
            props.icon?.let { TextSizedIcon(it) }
            Column(Modifier.weight(1f)) {
                Text(props.label)
                props.description?.let {
                    Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
                }
            }
            if (props.showCheck && props.selected) TextSizedIcon { Icon(CfIcons.Check, contentDescription = null) }
        }
    }
}

@Composable
internal fun SystemMenuOption(props: MenuOptionProps, modifier: Modifier) {
    val colors = CofobTheme.colors
    DropdownMenuItem(
        text = {
            Column {
                Text(props.label)
                props.description?.let {
                    Text(it, color = colors.textMuted, style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        onClick = props.onClick,
        modifier = modifier.background(if (props.selected) colors.accentSoft else Color.Transparent),
        leadingIcon = props.icon,
        trailingIcon = if (props.selected) {
            { Icon(CfIcons.Check, contentDescription = null, Modifier.size(20.dp)) }
        } else {
            null
        },
        enabled = props.enabled,
        contentPadding = ExposedDropdownMenuDefaults.ItemContentPadding,
    )
}
