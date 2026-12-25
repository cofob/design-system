package dev.cofob.design

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

public enum class CfSidePosition { Start, End }

/** What a narrow [CfSplit] does with the side: shows it above or below the content, or hides it. */
public enum class CfNarrowSide { Stacked, Hidden }

/**
 * Content with a narrow side, for example navigation or details.
 *
 * The two are next to each other from a width of 704 dp.
 */
@Composable
public fun CfSplit(
    side: @Composable ColumnScope.() -> Unit,
    modifier: Modifier = Modifier,
    sidePosition: CfSidePosition = CfSidePosition.Start,
    sideWidth: Dp = 224.dp * CofobTheme.metrics.densityScale,
    gap: Dp = CofobTheme.metrics.space8,
    narrowSide: CfNarrowSide = CfNarrowSide.Stacked,
    content: @Composable ColumnScope.() -> Unit,
) {
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val wide = maxWidth >= 704.dp
        val sideColumn: @Composable () -> Unit = {
            if (wide || narrowSide == CfNarrowSide.Stacked) {
                Column(if (wide) Modifier.width(sideWidth) else Modifier.fillMaxWidth(), content = side)
            }
        }
        val parts: @Composable (Modifier) -> Unit = {
            if (sidePosition == CfSidePosition.Start) sideColumn()
            Column(it, content = content)
            if (sidePosition == CfSidePosition.End) sideColumn()
        }
        if (wide) {
            Row(horizontalArrangement = Arrangement.spacedBy(gap)) { parts(Modifier.weight(1f)) }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(gap)) { parts(Modifier.fillMaxWidth()) }
        }
    }
}
