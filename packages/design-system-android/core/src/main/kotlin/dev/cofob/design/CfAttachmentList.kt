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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.cofob.design.tokens.CfConstants
import java.util.Locale

/**
 * File of a message.
 *
 * @param size size in bytes.
 * @param thumbnail small picture in place of the file type.
 * @param progress from 0 to 1 during the upload.
 * @param error why the upload failed.
 */
@Immutable
public class CfAttachment(
    public val id: String,
    public val name: String,
    public val size: Long? = null,
    public val thumbnail: Painter? = null,
    public val progress: Float? = null,
    public val error: String? = null,
)

/** Names of the buttons of a [CfAttachmentList] for screen readers. */
@Immutable
public class CfAttachmentLabels(public val remove: (String) -> String, public val retry: (String) -> String)

@Composable
public fun cfAttachmentLabels(): CfAttachmentLabels {
    val resources = LocalResources.current
    return CfAttachmentLabels(removeLabel()) { resources.getString(R.string.cf_retry_item, it) }
}

/**
 * Files of a message.
 *
 * @param onClick opens the file.
 * @param onRemove shows a button that removes the file.
 * @param onRetry shows a button at a file with an error.
 */
@Composable
public fun CfAttachmentList(
    items: List<CfAttachment>,
    modifier: Modifier = Modifier,
    label: String = stringResource(R.string.cf_attachments),
    onClick: ((String) -> Unit)? = null,
    onRemove: ((String) -> Unit)? = null,
    onRetry: ((String) -> Unit)? = null,
    labels: CfAttachmentLabels = cfAttachmentLabels(),
) {
    val space = CofobTheme.metrics.space2
    FlowRow(
        modifier.semantics { contentDescription = label },
        Arrangement.spacedBy(space),
        Arrangement.spacedBy(space),
    ) {
        for (item in items) key(item.id) { Attachment(item, onClick, onRemove, onRetry, labels) }
    }
}

@Composable
private fun Attachment(
    item: CfAttachment,
    onClick: ((String) -> Unit)?,
    onRemove: ((String) -> Unit)?,
    onRetry: ((String) -> Unit)?,
    labels: CfAttachmentLabels,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusMd)
    val interactionSource = remember { MutableInteractionSource() }
    val click = if (onClick == null) {
        Modifier.semantics(mergeDescendants = true) {}
    } else {
        Modifier.clickable(interactionSource, clickIndication(), role = Role.Button) { onClick(item.id) }
    }
    Row(
        Modifier
            .focusRing(interactionSource, metrics.radiusMd)
            .clip(shape)
            .background(if (interactionSource.isHighlighted()) colors.surfaceMuted else colors.surface)
            .border(1.dp, if (item.error != null) colors.danger else colors.border, shape),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(
            Modifier.weight(1f, fill = false).then(click).padding(metrics.space1),
            Arrangement.spacedBy(metrics.space2),
            Alignment.CenterVertically,
        ) {
            FileMark(item)
            Details(item, Modifier.widthIn(max = 224.dp * metrics.densityScale).padding(end = metrics.space2))
        }
        if (item.error != null && onRetry != null) {
            CfIconButton({ onRetry(item.id) }, labels.retry(item.name), variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) {
                Icon(CfIcons.RotateCw, contentDescription = null)
            }
        }
        if (onRemove != null) {
            CfIconButton({ onRemove(item.id) }, labels.remove(item.name), variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) {
                Icon(CfIcons.X, contentDescription = null, tint = colors.textMuted)
            }
        }
    }
}

/** The picture, or the letters of the file type. */
@Composable
private fun FileMark(item: CfAttachment) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val frame = Modifier.size(metrics.space10).clip(RoundedCornerShape(metrics.radiusSm))
    if (item.thumbnail != null) {
        Image(item.thumbnail, contentDescription = null, frame, contentScale = ContentScale.Crop)
    } else {
        Box(frame.background(colors.accentSoft).clearAndSetSemantics {}, Alignment.Center) {
            Text(
                fileExtension(item.name),
                color = colors.accent,
                maxLines = 1,
                softWrap = false,
                autoSize = TextAutoSize.StepBased(6.sp, 11.sp, 0.5.sp),
                style = cfTextStyle(11.sp, CfConstants.fontWeightSemibold),
            )
        }
    }
}

@Composable
private fun Details(item: CfAttachment, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val small = cfTextStyle(metrics.fontXs.small, lineHeight = metrics.lineHeightSnug)
    Column(modifier) {
        Text(
            item.name,
            color = colors.textStrong,
            overflow = TextOverflow.Ellipsis,
            maxLines = 1,
            style = cfTextStyle(metrics.fontSm.small, CfConstants.fontWeightMedium, metrics.lineHeightSnug),
        )
        when {
            item.error != null -> Text(item.error, color = colors.danger, style = small)
            item.progress != null -> ProgressTrack(
                item.progress,
                Modifier
                    .padding(vertical = metrics.space1)
                    .width(metrics.space10)
                    .height(4.dp * metrics.densityScale)
                    .semantics { contentDescription = item.name },
            )
            item.size != null -> Text(cfFormatBytes(item.size), color = colors.textMuted, style = small)
        }
    }
}

/** Up to four letters of the file extension, or an empty text. */
internal fun fileExtension(name: String): String =
    Regex("\\.([A-Za-z\\d]{1,4})$").find(name)?.groupValues?.get(1).orEmpty().uppercase(Locale.ROOT)
