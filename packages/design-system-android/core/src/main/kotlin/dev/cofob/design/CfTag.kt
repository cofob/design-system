package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource

/**
 * Keyword of an item. To enter tags, use [CfTagsInput].
 *
 * @param onRemove shows a button that removes the tag.
 * @param removeLabel name of the button for screen readers.
 */
@Composable
public fun CfTag(
    text: String,
    modifier: Modifier = Modifier,
    tone: CfTone = CfTone.Neutral,
    size: CfSize = CfSize.Md,
    onRemove: (() -> Unit)? = null,
    removeLabel: String = stringResource(R.string.cf_remove, text),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val color = if (tone == CfTone.Neutral) colors.textMuted else toneColor(tone)
    val (horizontal, vertical) = when (size) {
        CfSize.Sm -> metrics.space1_5 to metrics.space0_5
        CfSize.Md -> metrics.space2 to metrics.space0_5
        CfSize.Lg -> metrics.space3 to metrics.space1_5
    }
    Row(
        modifier
            .background(toneSurface(tone), CircleShape)
            .padding(
                PaddingValues(horizontal, vertical, if (onRemove == null) horizontal else metrics.space0_5, vertical),
            ),
        Arrangement.spacedBy(metrics.space0_5),
        Alignment.CenterVertically,
    ) {
        Text(text, Modifier.weight(1f, fill = false), color = color, style = badgeTextStyle(size))
        if (onRemove != null) {
            FieldButton(FieldAction(CfIcons.X, removeLabel, onClick = onRemove), CfSize.Sm, true, metrics.icon3_5, color)
        }
    }
}

/** The look of a small [CfTag] for other content. */
@Composable
internal fun TagFrame(content: @Composable () -> Unit) {
    val metrics = CofobTheme.metrics
    Box(Modifier.background(toneSurface(CfTone.Neutral), CircleShape).padding(metrics.space2, metrics.space0_5)) {
        CompositionLocalProvider(
            LocalContentColor provides CofobTheme.colors.textMuted,
            LocalTextStyle provides badgeTextStyle(CfSize.Sm),
            content = content,
        )
    }
}
