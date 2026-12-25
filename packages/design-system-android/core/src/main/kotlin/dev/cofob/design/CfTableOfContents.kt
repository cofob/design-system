package dev.cofob.design

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.node.LayoutAwareModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.platform.InspectorInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlin.math.roundToInt
import kotlinx.coroutines.launch

/** Section of a page, for a [CfTableOfContents]. */
@Immutable
public class CfTableOfContentsItem(
    public val id: String,
    public val label: String,
    public val children: List<CfTableOfContentsItem> = emptyList(),
)

/**
 * Links to the sections of a page.
 *
 * @param activeId the section that the user reads.
 * @param onSelect scrolls to the section.
 * @param label title above the links.
 */
@Composable
public fun CfTableOfContents(
    items: List<CfTableOfContentsItem>,
    activeId: String?,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_on_this_page),
) {
    val metrics = CofobTheme.metrics
    Column(modifier) {
        Text(
            label,
            Modifier.padding(bottom = metrics.space2).semantics { heading() },
            CofobTheme.colors.textStrong,
            style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightSemibold, metrics.lineHeightSnug),
        )
        Column(Modifier.selectableGroup()) { Links(items, activeId, onSelect, level = 0) }
    }
}

/**
 * Links to the sections of a page that scrolls. The section at the top of the screen is the active one.
 *
 * @param sections the sections of the page. Mark each one with [cfSection], and the page with [cfSections].
 */
@Composable
public fun CfTableOfContents(
    items: List<CfTableOfContentsItem>,
    sections: CfSectionState,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_on_this_page),
) {
    val scope = rememberCoroutineScope()
    CfTableOfContents(items, sections.activeId, { scope.launch { sections.scrollTo(it) } }, modifier, label)
}

@Composable
private fun Links(items: List<CfTableOfContentsItem>, activeId: String?, onSelect: (String) -> Unit, level: Int) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    for (item in items) {
        val active = item.id == activeId
        val interactionSource = remember { MutableInteractionSource() }
        val start = when (level) {
            0 -> metrics.space3
            1 -> metrics.space6
            else -> metrics.space6 + metrics.space3
        }
        Box(
            Modifier
                .fillMaxWidth()
                .drawBehind {
                    val line = 2.dp.toPx()
                    val left = if (layoutDirection == LayoutDirection.Ltr) 0f else size.width - line
                    drawRect(if (active) colors.accent else colors.border, Offset(left, 0f), Size(line, size.height))
                }
                .focusRing(interactionSource, metrics.radiusXs)
                .selectable(active, interactionSource, clickIndication()) { onSelect(item.id) }
                .heightIn(min = LocalMinimumInteractiveComponentSize.current)
                .padding(start = start, end = metrics.space3, top = metrics.space1_5, bottom = metrics.space1_5),
            Alignment.CenterStart,
        ) {
            Text(
                item.label,
                color = when {
                    active -> colors.accent
                    interactionSource.isHighlighted() -> colors.textStrong
                    else -> colors.textMuted
                },
                style = cfTextStyle(
                    metrics.fontSm.small,
                    if (active) CfConstants.fontWeightSemibold else CfConstants.fontWeightNormal,
                    metrics.lineHeightSnug,
                ),
            )
        }
        Links(item.children, activeId, onSelect, level + 1)
    }
}

/** Remembers the positions of the sections in a page that scrolls with [scrollState]. */
@Composable
public fun rememberCfSectionState(scrollState: ScrollState, initialActiveId: String? = null): CfSectionState =
    remember(scrollState) { CfSectionState(scrollState, initialActiveId) }

/** Positions of the sections of a page, and the section that the user reads. */
@Stable
public class CfSectionState internal constructor(private val scrollState: ScrollState, initialActiveId: String?) {
    private var page: LayoutCoordinates? = null
    private val sections = mutableMapOf<String, LayoutCoordinates>()
    private val tops = mutableStateMapOf<String, Int>()
    private var requested by mutableStateOf(initialActiveId)

    /** The last section with its start in the upper part of the screen. Null before the first section. */
    public val activeId: String? by derivedStateOf {
        val offset = scrollState.value
        // Without a layout, the maximum is not known.
        val end = scrollState.maxValue.takeIf { it < Int.MAX_VALUE } ?: 0
        val order = tops.entries.sortedBy { it.value }
        val passed = order.lastOrNull { it.value <= offset + scrollState.viewportSize * ACTIVATION_LINE }
        val selected = order.find { it.key == requested }
        when {
            offset < end -> passed?.key
            // The last sections are too short to come to the top, so the selected one stays active.
            selected != null && (offset == 0 || selected.value >= (passed?.value ?: 0)) -> selected.key
            offset == 0 -> null
            else -> order.lastOrNull()?.key
        }
    }

    /** Scrolls until the section is at the top. */
    public suspend fun scrollTo(id: String) {
        requested = id
        tops[id]?.let { scrollState.animateScrollTo(it) }
    }

    internal fun placePage(coordinates: LayoutCoordinates) {
        page = coordinates
        sections.forEach { (id, section) -> placeSection(id, section) }
    }

    internal fun placeSection(id: String, coordinates: LayoutCoordinates) {
        sections[id] = coordinates
        val content = page?.takeIf { it.isAttached } ?: return
        if (coordinates.isAttached) tops[id] = content.localPositionOf(coordinates).y.roundToInt()
    }

    internal fun remove(id: String) {
        sections -= id
        tops -= id
    }

    private companion object {
        const val ACTIVATION_LINE = 0.3f
    }
}

/** Marks the content that scrolls. It comes after `verticalScroll`. */
public fun Modifier.cfSections(state: CfSectionState): Modifier = onPlaced(state::placePage)

/** Marks the start of the section [id]. The element must be in the content with [cfSections]. */
public fun Modifier.cfSection(state: CfSectionState, id: String): Modifier = this then SectionElement(state, id)

private data class SectionElement(val state: CfSectionState, val id: String) : ModifierNodeElement<SectionNode>() {
    override fun create() = SectionNode(state, id)

    override fun update(node: SectionNode) {
        node.state.remove(node.id)
        node.state = state
        node.id = id
    }

    override fun InspectorInfo.inspectableProperties() {
        name = "cfSection"
    }
}

private class SectionNode(var state: CfSectionState, var id: String) : Modifier.Node(), LayoutAwareModifierNode {
    override fun onPlaced(coordinates: LayoutCoordinates) = state.placeSection(id, coordinates)

    override fun onDetach() = state.remove(id)
}
