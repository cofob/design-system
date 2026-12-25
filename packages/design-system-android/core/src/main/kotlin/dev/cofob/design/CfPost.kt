package dev.cofob.design

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.isUnspecified
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlin.math.roundToInt

/**
 * Article or other page, for [CfPostCard], [CfLatestPostCard], and [CfSearchResultCard].
 *
 * @param published date as text.
 * @param imageDescription text of [image] for screen readers. Null for a decoration.
 */
@Immutable
public class CfPost(
    public val title: String,
    public val description: String? = null,
    public val published: String? = null,
    public val updated: String? = null,
    public val readingTime: String? = null,
    public val tags: List<String> = emptyList(),
    public val image: Painter? = null,
    public val imageDescription: String? = null,
)

/** Preview of an article in a list. */
@Composable
public fun CfPostCard(post: CfPost, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    MediaCard(
        modifier.cardButton(
            onClick,
            interactionSource,
            metrics.radiusXl,
            if (highlighted) colors.surfaceMuted else colors.surfaceRaised,
            if (highlighted) colors.borderStrong else colors.border,
            borderWidth = 2.dp,
        ),
        minColumnWidth = 256.dp,
        image = post.image,
        imageDescription = post.imageDescription,
        imageFirst = true,
    ) {
        Column(Modifier.padding(metrics.space4), Arrangement.spacedBy(metrics.space3)) {
            PostMeta(post, metrics.fontSm.small, separator = null)
            CardTitle(AnnotatedString(post.title), metrics.font2xl.small, highlighted)
            post.description?.let { Text(it, color = colors.textMuted) }
            PostTags(post.tags) { Text(it) }
        }
    }
}

/**
 * Large link to the newest article.
 *
 * @param eyebrow short text above the title.
 */
@Composable
public fun CfLatestPostCard(
    post: CfPost,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    eyebrow: String = stringResource(R.string.cf_latest_post),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    MediaCard(
        modifier.cardButton(
            onClick,
            interactionSource,
            metrics.radiusLg,
            if (highlighted) colors.surface else colors.surfaceMuted,
            if (highlighted) colors.borderStrong else colors.border,
        ),
        minColumnWidth = 288.dp,
        image = post.image,
        imageDescription = post.imageDescription,
        imageFirst = false,
    ) {
        Column(Modifier.padding(metrics.space4)) {
            Text(
                eyebrow.uppercase(),
                Modifier.padding(bottom = metrics.space2).semantics { contentDescription = eyebrow },
                colors.accent,
                style = cfTextStyle(metrics.fontXs.small, CfConstants.fontWeightBold)
                    .copy(letterSpacing = CfConstants.letterSpacingWide),
            )
            CardTitle(AnnotatedString(post.title), metrics.fontXl.small, highlighted)
            post.description?.let {
                Text(
                    it,
                    Modifier.padding(top = metrics.space2),
                    colors.textMuted,
                    overflow = TextOverflow.Ellipsis,
                    maxLines = 3,
                    style = cfTextStyle(metrics.fontSm.small),
                )
            }
            PostMeta(post, metrics.fontXs.small, Modifier.padding(top = metrics.space3))
            // The whole card is the link.
            Row(
                Modifier.padding(top = metrics.space3).clearAndSetSemantics {},
                Arrangement.spacedBy(metrics.space1),
                Alignment.CenterVertically,
            ) {
                Text(stringResource(R.string.cf_read_article), color = colors.accent, fontWeight = CfConstants.fontWeightSemibold)
                TextSizedIcon { Icon(CfIcons.ArrowRight, contentDescription = null, tint = colors.accent) }
            }
        }
    }
}

/**
 * Result of a search. The words of [query] have a mark.
 */
@Composable
public fun CfSearchResultCard(result: CfPost, onClick: () -> Unit, modifier: Modifier = Modifier, query: String = "") {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    val mark = SpanStyle(colors.markerContrast, background = colors.marker)
    val marked = { text: String -> highlight(text, query, caseSensitive = false, mark) }
    Column(
        modifier
            .cardButton(
                onClick,
                interactionSource,
                metrics.radiusLg,
                if (highlighted) colors.surface else colors.surfaceMuted,
                if (highlighted) colors.borderStrong else colors.border,
            )
            .fillMaxWidth()
            .padding(metrics.space5),
        Arrangement.spacedBy(metrics.space2),
    ) {
        PostMeta(result, metrics.fontXs.small)
        CardTitle(marked(result.title), metrics.fontXl.small, highlighted)
        result.description?.let {
            Text(marked(it), color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small))
        }
        PostTags(result.tags) { Text(marked(it)) }
    }
}

@Composable
private fun Modifier.cardButton(
    onClick: () -> Unit,
    interactionSource: MutableInteractionSource,
    radius: Dp,
    background: Color,
    border: Color,
    borderWidth: Dp = 1.dp,
): Modifier {
    val shape = RoundedCornerShape(radius)
    return this
        .focusRing(interactionSource, radius)
        .clip(shape)
        .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = onClick)
        .background(background)
        .border(borderWidth, border, shape)
}

@Composable
private fun CardTitle(text: AnnotatedString, size: TextUnit, highlighted: Boolean) {
    Text(
        text,
        color = CofobTheme.colors.textStrong,
        textDecoration = if (highlighted) TextDecoration.Underline else null,
        style = cfTextStyle(size, CfConstants.fontWeightSemibold, CofobTheme.metrics.lineHeightSnug),
    )
}

@Composable
private fun PostMeta(post: CfPost, size: TextUnit, modifier: Modifier = Modifier, separator: String? = "·") {
    val parts = listOfNotNull(
        post.published?.let { stringResource(R.string.cf_published, it) },
        post.updated?.let { stringResource(R.string.cf_updated, it) },
        post.readingTime,
    )
    if (parts.isEmpty()) return
    FlowRow(modifier, Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        parts.forEachIndexed { index, part ->
            if (index > 0 && separator != null) {
                Text(separator, Modifier.clearAndSetSemantics {}, CofobTheme.colors.textMuted, style = cfTextStyle(size))
            }
            Text(part, color = CofobTheme.colors.textMuted, style = cfTextStyle(size))
        }
    }
}

@Composable
private fun PostTags(tags: List<String>, text: @Composable (String) -> Unit) {
    if (tags.isEmpty()) return
    val space = CofobTheme.metrics.space1_5
    FlowRow(horizontalArrangement = Arrangement.spacedBy(space), verticalArrangement = Arrangement.spacedBy(space)) {
        for (tag in tags) TagFrame { text(tag) }
    }
}

/** The image is next to the content when there is space for two columns, or above or below it. */
@Composable
private fun MediaCard(
    modifier: Modifier,
    minColumnWidth: Dp,
    image: Painter?,
    imageDescription: String?,
    imageFirst: Boolean,
    content: @Composable () -> Unit,
) {
    Layout(
        {
            Box(propagateMinConstraints = true) { content() }
            image?.let { Image(it, imageDescription, contentScale = ContentScale.Crop) }
        },
        modifier.fillMaxWidth(),
    ) { measurables, constraints ->
        val picture = measurables.getOrNull(1)
        val columns = picture != null && constraints.maxWidth >= minColumnWidth.roundToPx() * 2
        val width = if (columns) constraints.maxWidth / 2 else constraints.maxWidth
        val text = measurables[0].measure(Constraints(minWidth = width, maxWidth = width))
        val minHeight = 192.dp.roundToPx()
        val size = image?.intrinsicSize
        val natural = if (size == null || size.isUnspecified) minHeight else (width * size.height / size.width).roundToInt()
        val pictureHeight = maxOf(minHeight, if (columns) text.height else natural)
        val placed = picture?.measure(Constraints.fixed(width, pictureHeight))
        val height = if (columns) maxOf(text.height, pictureHeight) else text.height + (placed?.height ?: 0)
        layout(constraints.maxWidth, height) {
            if (columns) {
                // The title of the first card is in the middle of the picture.
                val top = if (imageFirst) (height - text.height) / 2 else 0
                text.placeRelative(if (imageFirst) width else 0, top)
                placed?.placeRelative(if (imageFirst) 0 else width, 0)
            } else {
                text.placeRelative(0, if (imageFirst) placed?.height ?: 0 else 0)
                placed?.placeRelative(0, if (imageFirst) 0 else text.height)
            }
        }
    }
}
