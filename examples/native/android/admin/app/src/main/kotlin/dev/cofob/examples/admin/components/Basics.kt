package dev.cofob.examples.admin.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCard
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfIconButtonSize
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.data.label

/** Icon from Lucide. Without a [label], it is a decoration. */
@Composable
fun AppIcon(@DrawableRes id: Int, label: String? = null) = Icon(painterResource(id), label)

/** Smaller and lighter text, for details. */
@Composable
fun MutedText(text: String, modifier: Modifier = Modifier) = Text(text, modifier, CofobTheme.colors.textMuted, style = CfTypography.textSm)

@Composable
fun Stack(modifier: Modifier = Modifier, gap: Dp = CofobTheme.metrics.space4, content: @Composable ColumnScope.() -> Unit) =
    Column(modifier.fillMaxWidth(), Arrangement.spacedBy(gap), content = content)

/** Buttons and texts in a row. They wrap where the space ends. */
@Composable
fun Inline(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val gap = CofobTheme.metrics.space2
    FlowRow(modifier, Arrangement.spacedBy(gap), Arrangement.spacedBy(gap), Alignment.CenterVertically) { content() }
}

/** As many columns as fit, all with the same width. */
@Composable
fun Grid(minWidth: Dp, modifier: Modifier = Modifier, items: List<@Composable () -> Unit>) {
    val gap = CofobTheme.metrics.space4
    BoxWithConstraints(modifier) {
        val columns = ((maxWidth + gap) / (minWidth + gap)).toInt().coerceIn(1, items.size)
        Stack(gap = gap) {
            for (row in items.chunked(columns)) {
                Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
                    row.forEach { Box(Modifier.weight(1f)) { it() } }
                    repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}

/** A card with a heading. */
@Composable
fun Section(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    actions: @Composable () -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) = CfCard(modifier.fillMaxWidth()) {
    Stack {
        Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                CfHeading(title, size = CfHeadingSize.Sm)
                if (!description.isNullOrEmpty()) MutedText(description)
            }
            actions()
        }
        content()
    }
}

/** A small button with an icon. */
@Composable
fun IconAction(label: String, @DrawableRes icon: Int, modifier: Modifier = Modifier, onClick: () -> Unit) =
    CfIconButton(onClick, label, modifier, CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) { AppIcon(icon) }
