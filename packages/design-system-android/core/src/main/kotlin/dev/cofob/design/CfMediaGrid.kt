package dev.cofob.design

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

public enum class CfMediaGridVariant { Fit, Tiles }

/**
 * Images and other media. [CfMediaGridVariant.Fit] shows all of each picture in one or two columns, and
 * [CfMediaGridVariant.Tiles] shows many small squares.
 *
 * @param minTileWidth smallest width of a tile.
 * @param content a [CfMediaGridItem] for each picture.
 */
@Composable
public fun CfMediaGrid(
    modifier: Modifier = Modifier,
    variant: CfMediaGridVariant = CfMediaGridVariant.Fit,
    minTileWidth: Dp = 112.dp,
    content: @Composable () -> Unit,
) {
    val tiles = variant == CfMediaGridVariant.Tiles
    val gap = if (tiles) CofobTheme.metrics.space1 else CofobTheme.metrics.space2
    CompositionLocalProvider(LocalMediaTiles provides tiles) {
        Layout(content, modifier.fillMaxWidth()) { measurables, constraints ->
            val space = gap.roundToPx()
            val columns = when {
                tiles -> ((constraints.maxWidth + space) / (minTileWidth.roundToPx() + space)).coerceAtLeast(1)
                constraints.maxWidth >= TwoColumns.roundToPx() -> 2
                else -> 1
            }
            val width = (constraints.maxWidth - space * (columns - 1)) / columns
            val item = if (tiles) Constraints.fixed(width, width) else Constraints(width, width)
            val rows = measurables.map { it.measure(item) }.chunked(columns)
            val height = rows.sumOf { row -> row.maxOf { it.height } } + space * (rows.size - 1).coerceAtLeast(0)
            layout(constraints.maxWidth, height) {
                var y = 0
                for (row in rows) {
                    row.forEachIndexed { index, cell -> cell.placeRelative(index * (width + space), y) }
                    y += row.maxOf { it.height } + space
                }
            }
        }
    }
}

/**
 * Picture of a [CfMediaGrid].
 *
 * @param caption text below the picture. A tile does not show it.
 * @param onClick for example opens a [CfLightbox].
 */
@Composable
public fun CfMediaGridItem(
    image: Painter,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    caption: String? = null,
    onClick: (() -> Unit)? = null,
) {
    val tile = LocalMediaTiles.current
    CfMediaGridItem(modifier, caption, onClick) {
        if (tile) {
            Image(image, contentDescription, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
        } else {
            val size = image.intrinsicSize
            val ratio = if (size.isSpecified && size.height > 0) Modifier.aspectRatio(size.width / size.height) else Modifier
            Image(image, contentDescription, Modifier.heightIn(max = 416.dp).then(ratio), contentScale = ContentScale.Fit)
        }
    }
}

/** Item with other content, for example a video. */
@Composable
public fun CfMediaGridItem(
    modifier: Modifier = Modifier,
    caption: String? = null,
    onClick: (() -> Unit)? = null,
    content: @Composable BoxScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val tile = LocalMediaTiles.current
    val radius = if (tile) metrics.radiusMd else metrics.radiusLg
    val shape = RoundedCornerShape(radius)
    val interactionSource = remember { MutableInteractionSource() }
    val click = if (onClick == null) {
        Modifier
    } else {
        Modifier
            .focusRing(interactionSource, radius)
            .clip(shape)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
    }
    Column(modifier, Arrangement.spacedBy(metrics.space2)) {
        Box(
            click
                .then(if (tile) Modifier.fillMaxSize() else Modifier.fillMaxWidth())
                .clip(shape)
                .background(colors.surfaceMuted)
                .then(if (tile) Modifier else Modifier.border(1.dp, colors.border, shape)),
            Alignment.Center,
            content = content,
        )
        if (caption != null && !tile) {
            Text(caption, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
        }
    }
}

private val TwoColumns = 560.dp
private val LocalMediaTiles = compositionLocalOf { false }
