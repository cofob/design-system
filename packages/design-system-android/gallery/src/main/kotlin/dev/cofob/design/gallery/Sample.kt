package dev.cofob.design.gallery

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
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
