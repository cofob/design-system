package dev.cofob.design

import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.ParentDataModifier
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.offset

private object FillsSlot : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any = FillsSlot
}

/** For a component that has its own lines and space, such as a [CfPanel] in a tab. The [Slot] around it then has none. */
internal fun Modifier.fillsSlot(): Modifier = then(FillsSlot)

private val Measurable.fills get() = parentData === FillsSlot

/** The composer, the recorder, and the action bar have another look in the footer of a [CfPanel]. */
internal val LocalPanelFooter = staticCompositionLocalOf { false }

/** Space around a content of an application. */
@Composable
internal fun Slot(modifier: Modifier, horizontal: Dp, vertical: Dp, divider: Boolean = false, content: @Composable () -> Unit) {
    val line: @Composable () -> Unit = { if (divider) HorizontalDivider(color = CofobTheme.colors.border) }
    Layout(listOf(line, content), modifier) { (lines, children), constraints ->
        val fills = children.any { it.fills }
        val x = if (fills) 0 else horizontal.roundToPx()
        val y = if (fills) 0 else vertical.roundToPx()
        val above = if (fills) emptyList() else lines.map { it.measure(constraints.copy(minHeight = 0)) }
        val top = above.sumOf { it.height } + y
        val placeables = children.map { it.measure(constraints.copy(minWidth = 0, minHeight = 0).offset(-2 * x, -top - y)) }
        val width = constraints.constrainWidth((placeables.maxOfOrNull { it.width } ?: 0) + 2 * x)
        val height = constraints.constrainHeight((placeables.maxOfOrNull { it.height } ?: 0) + top + y)
        layout(width, height) {
            above.forEach { it.placeRelative(0, 0) }
            placeables.forEach { it.placeRelative(x, top) }
        }
    }
}
