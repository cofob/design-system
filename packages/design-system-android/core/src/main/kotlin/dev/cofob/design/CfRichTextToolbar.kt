package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

private val ALL_LEVELS = listOf(1, 2, 3)

/** The tools of a [CfRichTextEditor]. */
@Stable
public class CfRichTextToolbarScope internal constructor(
    private val state: CfRichTextState,
    private val labels: CfRichTextEditorLabels,
    private val enabled: Boolean,
    private val onLink: () -> Unit,
) {
    @Composable
    public fun AllTools() {
        Undo()
        Redo()
        Headings()
        Bold()
        Italic()
        Code()
        Link()
        BulletList()
        OrderedList()
    }

    @Composable
    public fun Undo() {
        Tool({ state.undo() }, labels.undo, enabled = state.canUndo) { ToolIcon(CfIcons.Undo2) }
    }

    @Composable
    public fun Redo() {
        Tool({ state.redo() }, labels.redo, enabled = state.canRedo) { ToolIcon(CfIcons.Redo2) }
    }

    @Composable
    public fun Bold() {
        Format(CfRichTextFormat.Bold, labels.bold, CfIcons.Bold)
    }

    @Composable
    public fun Italic() {
        Format(CfRichTextFormat.Italic, labels.italic, CfIcons.Italic)
    }

    @Composable
    public fun Code() {
        Format(CfRichTextFormat.Code, labels.code, CfIcons.Code)
    }

    @Composable
    public fun Link() {
        Tool(onLink, labels.link, active = state.link != null) { ToolIcon(CfIcons.Link) }
    }

    @Composable
    public fun BulletList() {
        Block(CfRichTextBlockType.BulletList, labels.bulletList, CfIcons.List)
    }

    @Composable
    public fun OrderedList() {
        Block(CfRichTextBlockType.OrderedList, labels.orderedList, CfIcons.ListOrdered)
    }

    /** Menu with the text style of the line. */
    @Composable
    public fun Headings(levels: List<Int> = ALL_LEVELS) {
        val metrics = CofobTheme.metrics
        var open by remember { mutableStateOf(false) }
        val level = state.headingLevel
        val name = level?.let(labels.headingLevel) ?: labels.paragraph
        Box {
            ToolBox({ open = true }, active = null, enabled, Modifier.semantics { contentDescription = "${labels.heading}, $name" }) {
                // The name changes, and the tools after it must not move.
                Row(
                    Modifier.widthIn(min = 116.dp * metrics.densityScale).padding(horizontal = metrics.space2).clearAndSetSemantics {},
                    Arrangement.SpaceBetween,
                    Alignment.CenterVertically,
                ) {
                    Text(name, style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightMedium))
                    Icon(CfIcons.ChevronDown, contentDescription = null, Modifier.size(metrics.icon3_5))
                }
            }
            val items = (listOf<Int?>(null) + levels).map {
                CfMenuItem(
                    id = "${it ?: 0}",
                    label = it?.let(labels.headingLevel) ?: labels.paragraph,
                    type = CfMenuItemType.Radio,
                    checked = it == level && state.blockType.let { type -> type == CfRichTextBlockType.Heading || type == CfRichTextBlockType.Paragraph },
                )
            }
            CfDropdownMenu(open, { open = false }, items, { item ->
                val chosen = item.id.toInt()
                state.setBlockType(if (chosen == 0) CfRichTextBlockType.Paragraph else CfRichTextBlockType.Heading, chosen.coerceAtLeast(1))
            })
        }
    }

    /**
     * Another tool.
     *
     * @param label name for screen readers.
     * @param active the state of a tool that is on or off.
     */
    @Composable
    public fun Tool(
        onClick: () -> Unit,
        label: String,
        modifier: Modifier = Modifier,
        active: Boolean? = null,
        enabled: Boolean = true,
        icon: @Composable () -> Unit,
    ) {
        ToolBox(onClick, active, enabled && this.enabled, modifier.semantics { contentDescription = label }, icon)
    }

    @Composable
    private fun Format(format: CfRichTextFormat, label: String, icon: ImageVector) {
        Tool({ state.toggle(format) }, label, active = state.isActive(format)) { ToolIcon(icon) }
    }

    @Composable
    private fun Block(type: CfRichTextBlockType, label: String, icon: ImageVector) {
        Tool({ state.toggleBlockType(type) }, label, active = state.blockType == type) { ToolIcon(icon) }
    }
}

@Composable
private fun ToolIcon(icon: ImageVector) {
    Icon(icon, contentDescription = null, Modifier.size(CofobTheme.metrics.icon4))
}

@Composable
private fun ToolBox(onClick: () -> Unit, active: Boolean?, enabled: Boolean, modifier: Modifier, content: @Composable () -> Unit) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val shape = if (CofobTheme.style == CfStyle.Cofob) RoundedCornerShape(metrics.radiusMd) else CircleShape
    val background = when {
        active == true -> colors.accentSoft
        enabled && interactionSource.isHighlighted() -> colors.surfaceMuted
        else -> Color.Transparent
    }
    val click = if (active == null) {
        Modifier.clickable(interactionSource, clickIndication(), enabled, role = Role.Button, onClick = onClick)
    } else {
        Modifier.toggleable(active, interactionSource, clickIndication(), enabled, Role.Switch) { onClick() }
    }
    CompositionLocalProvider(LocalContentColor provides if (active == true) colors.accent else colors.textMuted) {
        Box(
            modifier
                .then(click)
                .minimumInteractiveComponentSize()
                .focusRing(interactionSource, metrics.radiusMd)
                .alpha(if (enabled) 1f else 0.55f)
                .background(background, shape)
                .defaultMinSize(metrics.controlHeightSm, metrics.controlHeightSm),
            Alignment.Center,
        ) { content() }
    }
}
