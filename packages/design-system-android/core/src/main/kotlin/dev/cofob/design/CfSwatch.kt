package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/** Colors of a theme or a product with its name. For a color that people can change, use [CfColorField]. */
@Composable
public fun CfSwatch(colors: List<Color>, label: String, modifier: Modifier = Modifier) {
    val metrics = CofobTheme.metrics
    Row(modifier, Arrangement.spacedBy(metrics.space2), Alignment.CenterVertically) {
        Row(
            Modifier
                .border(1.dp, CofobTheme.colors.borderStrong, CircleShape)
                .padding(1.dp)
                .clip(CircleShape),
        ) {
            colors.forEach { Spacer(Modifier.size(14.dp * metrics.densityScale).background(it)) }
        }
        Text(label)
    }
}
