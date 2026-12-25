package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.input.then
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

public enum class CfSectionLayout { Stacked, SideBySide }

public enum class CfSectionSurface { Canvas, Subtle, Accent }

/**
 * Part of a screen with a title and space around it.
 *
 * @param eyebrow short text above the title.
 * @param layout with [CfSectionLayout.SideBySide], the title is next to the content if there is enough space.
 * @param spacing space above and below.
 */
@Composable
public fun CfSection(
    modifier: Modifier = Modifier,
    title: String? = null,
    titleSize: CfHeadingSize = CfHeadingSize.Xl,
    description: String? = null,
    eyebrow: String? = null,
    layout: CfSectionLayout = CfSectionLayout.Stacked,
    spacing: CfSize = CfSize.Md,
    surface: CfSectionSurface = CfSectionSurface.Canvas,
    content: @Composable ColumnScope.() -> Unit,
) {
    val metrics = CofobTheme.metrics
    val margin = when (spacing) {
        CfSize.Sm -> metrics.space6
        CfSize.Md -> metrics.space10
        CfSize.Lg -> metrics.space16
    }
    val color = when (surface) {
        CfSectionSurface.Canvas -> null
        CfSectionSurface.Subtle -> CofobTheme.colors.surfaceMuted
        CfSectionSurface.Accent -> CofobTheme.colors.accentSoft
    }
    val box = Modifier.fillMaxWidth().padding(vertical = margin).then(
        if (color == null) {
            Modifier
        } else {
            Modifier.background(color, RoundedCornerShape(metrics.radiusXl)).padding(metrics.space6)
        },
    )
    val header: @Composable (Modifier) -> Unit = {
        if (title != null || description != null || eyebrow != null) {
            SectionHeader(title, titleSize, description, eyebrow, it)
        }
    }
    if (layout == CfSectionLayout.Stacked) {
        Column(modifier.then(box)) {
            header(Modifier.padding(bottom = metrics.space4))
            content()
        }
    } else {
        BoxWithConstraints(modifier.then(box)) {
            if (maxWidth < 704.dp) {
                Column {
                    header(Modifier.padding(bottom = metrics.space4))
                    content()
                }
            } else {
                Row(horizontalArrangement = Arrangement.spacedBy(metrics.space8)) {
                    header(Modifier.width((this@BoxWithConstraints.maxWidth / 4).coerceIn(192.dp, 352.dp)))
                    Column(Modifier.weight(1f), content = content)
                }
            }
        }
    }
}

@Composable
private fun SectionHeader(
    title: String?,
    titleSize: CfHeadingSize,
    description: String?,
    eyebrow: String?,
    modifier: Modifier,
) {
    val metrics = CofobTheme.metrics
    Column(modifier, Arrangement.spacedBy(metrics.space2)) {
        eyebrow?.let {
            Text(
                it.uppercase(LocalConfiguration.current.locales[0]),
                color = CofobTheme.colors.accent,
                style = cfTextStyle(metrics.fontXs.small, CfConstants.fontWeightBold)
                    .copy(letterSpacing = CfConstants.letterSpacingWide),
            )
        }
        title?.let { CfHeading(it, size = titleSize) }
        description?.let { Text(it, Modifier.widthIn(max = 608.dp), color = CofobTheme.colors.textMuted) }
    }
}
