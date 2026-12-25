package dev.cofob.design.gallery

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.cofob.design.CofobTheme

/** A box with a border, to show where a layout puts its content. */
@Composable
fun Sample(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        modifier
            .border(1.dp, CofobTheme.colors.border, RoundedCornerShape(CofobTheme.metrics.radiusLg))
            .padding(CofobTheme.metrics.space3),
    )
}

/** A drawing of hills, for the examples with images. */
@Composable
fun hills(sky: Color, ground: Color, peaks: String = "m0 9 5-5 4 3 3-3 4 5"): Painter {
    val image = remember(sky, ground, peaks) {
        ImageVector.Builder(defaultWidth = 320.dp, defaultHeight = 180.dp, viewportWidth = 16f, viewportHeight = 9f)
            .addPath(addPathNodes("M0 0h16v9H0"), fill = SolidColor(sky))
            .addPath(addPathNodes(peaks), fill = SolidColor(ground))
            .build()
    }
    return rememberVectorPainter(image)
}

/** Buttons and labels in lines. */
@Composable
fun Wrap(gap: Dp = 8.dp, content: @Composable () -> Unit) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(gap),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) { content() }
}

@Composable
fun lake(): Painter = hills(Color(0xFF7DD3FC), Color(0xFF166534))

@Composable
fun ridge(): Painter = hills(Color(0xFFFDBA74), Color(0xFF475569), "m0 9 7-7 9 7")

@Composable
fun forest(): Painter = hills(Color(0xFFBBF7D0), Color(0xFF15803D), "m1 9 3-7 3 7 2-5 3 5 2-6 2 6")
