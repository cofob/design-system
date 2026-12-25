package dev.cofob.design

import android.content.ClipDescription
import android.content.Context
import android.content.Intent
import android.graphics.ImageDecoder
import android.net.Uri
import android.provider.OpenableColumns
import android.text.format.Formatter
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts.OpenDocument
import androidx.activity.result.contract.ActivityResultContracts.OpenMultipleDocuments
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import java.io.IOException
import kotlin.math.roundToInt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** A file that the user chose. Read it with the `ContentResolver`. */
@Immutable
public class CfFile(
    public val uri: Uri,
    public val name: String,
    public val size: Long? = null,
    public val mimeType: String? = null,
) {
    override fun equals(other: Any?): Boolean = other is CfFile && other.uri == uri

    override fun hashCode(): Int = uri.hashCode()
}

/**
 * State of an upload that the app does.
 *
 * @param progress from 0 to 1.
 * @param error message at the file.
 */
@Immutable
public class CfFileState(public val progress: Float? = null, public val error: String? = null)

/**
 * Opens the file picker of the system and shows the chosen files. The app uploads them.
 *
 * For images and videos, the photo picker opens.
 *
 * @param accept MIME types, such as `image/` with a star.
 * @param maxSize largest size of a file in bytes.
 * @param prompt text of the button.
 * @param thumbnails shows a small preview of each image.
 * @param fileState state of the upload of a file.
 * @param onRetry shows a button at a file with an error.
 * @param removeLabel name of the button of a file for screen readers.
 */
@Composable
public fun CfFileUpload(
    files: List<CfFile>,
    onFilesChange: (List<CfFile>) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    accept: List<String> = listOf("*/*"),
    multiple: Boolean = false,
    maxFiles: Int = if (multiple) Int.MAX_VALUE else 1,
    maxSize: Long = Long.MAX_VALUE,
    enabled: Boolean = true,
    required: Boolean = false,
    prompt: String = stringResource(if (multiple) R.string.cf_upload_choose_files else R.string.cf_upload_choose_file),
    hint: String? = null,
    error: String? = null,
    thumbnails: Boolean = false,
    fileState: (CfFile) -> CfFileState? = { null },
    onRetry: ((CfFile) -> Unit)? = null,
    removeLabel: (CfFile) -> String = removeFileLabel(),
) {
    val active = enabled && LocalGroupEnabled.current
    val context = LocalContext.current
    val resources = LocalResources.current
    val scope = rememberCoroutineScope()
    var problem by remember { mutableStateOf<String?>(null) }
    val current by rememberUpdatedState(files)
    val change by rememberUpdatedState(onFilesChange)
    val launcher = rememberLauncherForActivityResult(remember(accept, multiple) { PickFiles(accept, multiple) }) { uris ->
        if (uris.isEmpty()) return@rememberLauncherForActivityResult
        scope.launch {
            val chosen = withContext(Dispatchers.IO) { uris.map { readFile(context, it) } }
            val accepted = chosen.filter { it.isAccepted(accept) && (it.size ?: 0) <= maxSize }
            val wanted = if (multiple) (current + accepted).distinct() else accepted.take(1)
            val rejected = chosen.size - accepted.size
            problem = when {
                rejected > 0 -> resources.getQuantityString(R.plurals.cf_upload_rejected, rejected, rejected)
                wanted.size > maxFiles -> resources.getString(R.string.cf_upload_limit)
                else -> null
            }
            if (accepted.isNotEmpty()) change(wanted.take(maxFiles))
        }
    }
    val message = error ?: problem
    Column(modifier.fillMaxWidth(), Arrangement.spacedBy(CofobTheme.metrics.space2)) {
        FieldLabel(label, required)
        val name = spokenLabel(label, required)
        val button = Modifier.semantics {
            contentDescription = "$name, $prompt"
            message?.let { error(it) }
        }
        if (CofobTheme.style == CfStyle.Cofob) {
            DropZone(prompt, hint, active, message != null, button) { launcher.launch(Unit) }
        } else {
            CfButton(
                onClick = { launcher.launch(Unit) },
                modifier = button,
                variant = CfButtonVariant.Secondary,
                enabled = active,
                leading = { Icon(CfIcons.Upload, contentDescription = null) },
            ) { Text(prompt) }
            FieldMessage(hint, error = null, count = null)
        }
        message?.let { ErrorText(it) }
        files.forEach { file ->
            FileRow(
                file = file,
                state = fileState(file),
                thumbnail = thumbnails && file.mimeType.orEmpty().startsWith("image/"),
                enabled = active,
                removeLabel = removeLabel(file),
                onRemove = {
                    problem = null
                    onFilesChange(files - file)
                },
                onRetry = onRetry?.let { { it(file) } },
            )
        }
    }
}

@Composable
private fun removeFileLabel(): (CfFile) -> String {
    val remove = removeLabel()
    return { remove(it.name) }
}

/** The photo picker for images and videos, the file picker for other types. */
private class PickFiles(accept: List<String>, private val multiple: Boolean) : ActivityResultContract<Unit, List<Uri>>() {
    private val types = accept.toTypedArray()
    private val media: PickVisualMedia.VisualMediaType? = when {
        types.isEmpty() -> null
        types.size == 1 && types[0] == "image/*" -> PickVisualMedia.ImageOnly
        types.size == 1 && types[0] == "video/*" -> PickVisualMedia.VideoOnly
        types.size == 1 && types[0].matches(Regex("(image|video)/.+")) -> PickVisualMedia.SingleMimeType(types[0])
        types.all { it == "image/*" || it == "video/*" } -> PickVisualMedia.ImageAndVideo
        else -> null
    }

    override fun createIntent(context: Context, input: Unit): Intent = when {
        media != null && multiple -> PickMultipleVisualMedia().createIntent(context, PickVisualMediaRequest(media))
        media != null -> PickVisualMedia().createIntent(context, PickVisualMediaRequest(media))
        multiple -> OpenMultipleDocuments().createIntent(context, types)
        else -> OpenDocument().createIntent(context, types)
    }

    override fun parseResult(resultCode: Int, intent: Intent?): List<Uri> =
        OpenMultipleDocuments().parseResult(resultCode, intent)
}

private fun CfFile.isAccepted(accept: List<String>): Boolean =
    mimeType == null || accept.any { ClipDescription.compareMimeTypes(mimeType, it) }

private fun readFile(context: Context, uri: Uri): CfFile {
    val columns = arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
    val type = context.contentResolver.getType(uri)
    context.contentResolver.query(uri, columns, null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
            val size = if (cursor.isNull(1)) null else cursor.getLong(1)
            return CfFile(uri, cursor.getString(0) ?: uri.lastPathSegment.orEmpty(), size, type)
        }
    }
    return CfFile(uri, uri.lastPathSegment.orEmpty(), mimeType = type)
}

@Composable
private fun DropZone(
    prompt: String,
    hint: String?,
    enabled: Boolean,
    invalid: Boolean,
    modifier: Modifier,
    onClick: () -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val pressed by interactionSource.collectIsPressedAsState()
    val highlighted = enabled && (hovered || pressed)
    val border = when {
        highlighted -> colors.accent
        invalid -> colors.danger
        else -> colors.borderStrong
    }
    Column(
        modifier
            .fillMaxWidth()
            .focusRing(interactionSource, metrics.radiusLg)
            .alpha(if (enabled) 1f else 0.55f)
            .background(if (highlighted) colors.accentSoft else colors.surface, RoundedCornerShape(metrics.radiusLg))
            .drawBehind {
                val line = 1.dp.toPx()
                val dash = PathEffect.dashPathEffect(floatArrayOf(4 * line, 3 * line))
                drawRoundRect(
                    border,
                    Offset(line / 2, line / 2),
                    Size(size.width - line, size.height - line),
                    CornerRadius(metrics.radiusLg.toPx()),
                    Stroke(line, pathEffect = dash),
                )
            }
            .clickable(interactionSource, null, enabled, role = Role.Button, onClick = onClick)
            .heightIn(min = 128.dp * metrics.densityScale)
            .padding(metrics.space5),
        Arrangement.spacedBy(metrics.space2, Alignment.CenterVertically),
        Alignment.CenterHorizontally,
    ) {
        Text(
            prompt,
            color = colors.textStrong,
            textAlign = TextAlign.Center,
            style = cfTextStyle(metrics.fontMd.small, CfConstants.fontWeightSemibold),
        )
        hint?.let {
            Text(it, color = colors.textMuted, textAlign = TextAlign.Center, style = cfTextStyle(metrics.fontSm.small))
        }
    }
}

@Composable
private fun FileRow(
    file: CfFile,
    state: CfFileState?,
    thumbnail: Boolean,
    enabled: Boolean,
    removeLabel: String,
    onRemove: () -> Unit,
    onRetry: (() -> Unit)?,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusMd)
    val failed = state?.error != null
    val remove: @Composable () -> Unit = {
        val text = stringResource(R.string.cf_upload_remove)
        FileAction(text, removeLabel, colors.danger, colors.dangerSurface, enabled, onRemove)
    }
    Column(
        Modifier
            .fillMaxWidth()
            .background(colors.surfaceRaised, shape)
            .border(1.dp, if (failed) colors.danger else colors.border, shape)
            .padding(horizontal = metrics.space3, vertical = metrics.space2),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(metrics.space3), verticalAlignment = Alignment.CenterVertically) {
            if (thumbnail) Thumbnail(file.uri)
            FileDetails(file, state, Modifier.weight(1f))
            if (!failed || onRetry == null) remove()
        }
        // Two buttons have their own line.
        if (failed && onRetry != null) {
            Row(Modifier.align(Alignment.End), Arrangement.spacedBy(metrics.space3)) {
                val text = stringResource(R.string.cf_upload_retry)
                FileAction(text, "$text ${file.name}", colors.accent, colors.accentSoft, enabled, onRetry)
                remove()
            }
        }
    }
}

@Composable
private fun FileDetails(file: CfFile, state: CfFileState?, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    val progress = state?.progress.takeIf { state?.error == null }
    val meta = listOfNotNull(
        file.size?.let { Formatter.formatShortFileSize(LocalContext.current, it) },
        progress?.let { if (it >= 1) stringResource(R.string.cf_uploaded) else "${(it * 100).roundToInt()}%" },
    )
    Column(modifier) {
        Text(file.name)
        if (meta.isNotEmpty()) {
            Text(
                meta.joinToString(" · "),
                color = CofobTheme.colors.textMuted,
                style = cfTextStyle(metrics.fontSm.small),
            )
        }
        state?.error?.let { ErrorText(it) }
        if (progress != null && progress < 1) {
            UploadProgress(
                progress,
                Modifier
                    .fillMaxWidth()
                    .padding(top = metrics.space1)
                    .height(metrics.space1_5)
                    .semantics { contentDescription = file.name },
            )
        }
    }
}

@Composable
private fun UploadProgress(progress: Float, modifier: Modifier) {
    if (CofobTheme.style == CfStyle.Cofob) {
        val colors = CofobTheme.colors
        LinearProgressIndicator(
            { progress },
            modifier,
            colors.accent,
            colors.surfaceMuted,
            gapSize = 0.dp,
            drawStopIndicator = {},
        )
    } else {
        LinearProgressIndicator({ progress }, modifier)
    }
}

@Composable
private fun FileAction(
    text: String,
    description: String,
    color: Color,
    highlight: Color,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val shape = RoundedCornerShape(metrics.radiusSm)
    Box(
        Modifier
            .focusRing(interactionSource, metrics.radiusSm)
            .background(if (enabled && (pressed || hovered)) highlight else Color.Transparent, shape)
            .clickable(interactionSource, null, enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = description }
            .heightIn(min = LocalMinimumInteractiveComponentSize.current)
            .padding(horizontal = metrics.space1),
        Alignment.Center,
    ) {
        Text(text, Modifier.clearAndSetSemantics {}, color = color)
    }
}

/** A preview of an image. It stays empty for a file that Android cannot read. */
@Composable
private fun Thumbnail(uri: Uri) {
    val resolver = LocalContext.current.contentResolver
    val metrics = CofobTheme.metrics
    val size = with(LocalDensity.current) { metrics.space10.roundToPx() }
    val image by produceState<ImageBitmap?>(null, uri, size) {
        value = withContext(Dispatchers.IO) {
            try {
                ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri)) { decoder, info, _ ->
                    val scale = size.toFloat() / minOf(info.size.width, info.size.height)
                    decoder.setTargetSize(
                        (info.size.width * scale).roundToInt().coerceAtLeast(1),
                        (info.size.height * scale).roundToInt().coerceAtLeast(1),
                    )
                }.asImageBitmap()
            } catch (_: IOException) {
                null
            }
        }
    }
    val frame = Modifier
        .size(metrics.space10)
        .clip(RoundedCornerShape(metrics.radiusSm))
        .background(CofobTheme.colors.surfaceMuted)
    Box(frame) {
        image?.let { Image(it, contentDescription = null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop) }
    }
}
