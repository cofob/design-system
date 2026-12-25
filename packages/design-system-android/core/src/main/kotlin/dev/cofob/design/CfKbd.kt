package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.cofob.design.tokens.CfConstants

/** One key, or keys that people press together: `CfKbd("Ctrl", "K")`. [label] is the text for screen readers. */
@Composable
public fun CfKbd(
    vararg keys: String,
    modifier: Modifier = Modifier,
    separator: String = "+",
    label: String? = null,
) {
    val colors = CofobTheme.colors
    val shape = RoundedCornerShape(CofobTheme.metrics.radiusXs)
    val base = LocalTextStyle.current.fontSize
    val fontSize = if (base.value * 0.8125f < 11) 11.sp else base * 0.8125f
    val style = cfTextStyle(fontSize, CfConstants.fontWeightSemibold, lineHeight = 1.35f)
    val em = with(LocalDensity.current) { fontSize.toDp() }
    Row(
        modifier.semantics(mergeDescendants = true) { label?.let { contentDescription = it } },
        Arrangement.spacedBy(em * 0.25f),
        Alignment.CenterVertically,
    ) {
        keys.forEachIndexed { index, key ->
            if (index > 0) Text(separator, color = colors.textMuted, style = cfTextStyle(fontSize, lineHeight = 1.35f))
            Text(
                key,
                Modifier
                    // The lower edge of a key.
                    .background(colors.borderStrong, shape)
                    .padding(bottom = 1.dp)
                    .background(colors.surfaceRaised, shape)
                    .border(1.dp, colors.borderStrong, shape)
                    .widthIn(min = em * 1.75f)
                    .padding(horizontal = em * 0.4f, vertical = em * 0.125f),
                color = colors.textStrong,
                textAlign = TextAlign.Center,
                style = style,
            )
        }
    }
}
