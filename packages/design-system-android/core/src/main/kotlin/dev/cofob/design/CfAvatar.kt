package dev.cofob.design

import android.icu.text.BreakIterator
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.setText
import androidx.compose.ui.text.substring
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * Picture of a person, or the first letters of the [name].
 *
 * @param contentDescription text for screen readers. Null next to a visible name.
 * @param badge count at the corner. More than 99 shows as 99+, and 0 shows nothing.
 * @param dot a dot at the corner instead of a count.
 * @param badgeLabel what the badge means, for screen readers. The default is the count.
 */
@Composable
public fun CfAvatar(
    name: String,
    modifier: Modifier = Modifier,
    image: Painter? = null,
    contentDescription: String? = name,
    size: CfSize = CfSize.Md,
    badge: Int = 0,
    dot: Boolean = false,
    badgeLabel: String? = null,
) {
    val metrics = CofobTheme.metrics
    val scale = metrics.densityScale
    val (diameter, fontSize) = when (size) {
        CfSize.Sm -> 32.dp * scale to metrics.fontXs.small
        CfSize.Md -> 40.dp * scale to metrics.fontSm.small
        CfSize.Lg -> 48.dp * scale to metrics.fontMd.small
    }
    val shownBadge = badgeText(badge, dot)
    Box(
        modifier
            .size(diameter)
            .clearAndSetSemantics {
                if (contentDescription != null) {
                    this.contentDescription = nameWithBadge(contentDescription, shownBadge, badgeLabel)
                    role = Role.Image
                }
            }
            .then(if (shownBadge == null) Modifier else Modifier.cofobBadge(shownBadge))
            .background(CofobTheme.colors.accentSoft, CircleShape)
            .clip(CircleShape),
        Alignment.Center,
    ) {
        if (image == null) {
            // Large text of the system must not leave the circle.
            val limit = with(LocalDensity.current) { (diameter * 0.45f).toSp() }
            Text(
                initials(name),
                color = CofobTheme.colors.accent,
                maxLines = 1,
                style = cfTextStyle(
                    if (fontSize.value > limit.value) limit else fontSize,
                    CfConstants.fontWeightBold,
                    lineHeight = 1f,
                ),
            )
        } else {
            Image(image, contentDescription = null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        }
    }
}

/** The first character of the first two words. An emoji stays whole. */
internal fun initials(name: String): String = name.trim().split(Regex("\\s+")).take(2).joinToString("") { word ->
    val characters = BreakIterator.getCharacterInstance().apply { setText(word) }
    val end = characters.next()
    if (end == BreakIterator.DONE) "" else word.substring(0, end).uppercase()
}
