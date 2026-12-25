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

@Composable
fun heart(): Painter {
    val path = "M12 21.4 10.6 20.1C5.4 15.4 2 12.3 2 8.5A5.5 5.5 0 0 1 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3A5.5 " +
        "5.5 0 0 1 22 8.5c0 3.8-3.4 6.9-8.6 11.6z"
    val image = remember {
        ImageVector.Builder(defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f)
            .addPath(addPathNodes(path), fill = SolidColor(Color(0xFFE11D48)))
            .build()
    }
    return rememberVectorPainter(image)
}

/** A drawing of a mouse, for the examples with stickers. */
@Composable
fun mouse(): Painter {
    val image = remember {
        val ear = "a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0"
        ImageVector.Builder(defaultWidth = 192.dp, defaultHeight = 192.dp, viewportWidth = 8f, viewportHeight = 8f)
            .addPath(addPathNodes("M.5 2$ear M4.5 2$ear"), fill = SolidColor(Color(0xFFFFC0CB)))
            .addPath(addPathNodes("M1 8V5l3-3 3 3v3"), fill = SolidColor(Color.Gray))
            .build()
    }
    return rememberVectorPainter(image)
}
