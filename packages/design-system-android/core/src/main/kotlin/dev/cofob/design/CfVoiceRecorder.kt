package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlin.time.Duration

/** Unavailable is without a microphone, or without the permission. */
public enum class CfVoiceRecorderStatus { Waiting, Recording, Unavailable }

/** Texts of a [CfVoiceRecorder]. */
@Immutable
public class CfVoiceRecorderLabels(
    public val recorder: String,
    public val waiting: String,
    public val cancel: String,
    public val send: String,
    public val unavailable: String,
)

@Composable
public fun cfVoiceRecorderLabels(
    recorder: String = stringResource(R.string.cf_voice_message),
    waiting: String = stringResource(R.string.cf_microphone_waiting),
    cancel: String = stringResource(R.string.cf_cancel),
    send: String = stringResource(R.string.cf_send),
    unavailable: String = stringResource(R.string.cf_microphone_unavailable),
): CfVoiceRecorderLabels = CfVoiceRecorderLabels(recorder, waiting, cancel, send, unavailable)

/**
 * Shows a recording of a voice message. The application asks for the permission, records, and gives the state.
 *
 * @param levels loudness from 0 to 1, the newest one at the end. The recorder shows the last ones.
 * @param onSend the person wants to send the recording.
 * @param onCancel runs after the cancel button or Escape. Stop the recording and remove the recorder here.
 */
@Composable
public fun CfVoiceRecorder(
    status: CfVoiceRecorderStatus,
    duration: Duration,
    levels: List<Float>,
    onSend: () -> Unit,
    onCancel: () -> Unit,
    modifier: Modifier = Modifier,
    labels: CfVoiceRecorderLabels = cfVoiceRecorderLabels(),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusXl)
    val recording = status == CfVoiceRecorderStatus.Recording
    val focus = remember { FocusRequester() }
    // The button that opened the recorder is often gone.
    LaunchedEffect(Unit) { focus.requestFocus() }
    Row(
        modifier
            .widthIn(max = if (LocalPanelFooter.current) Dp.Unspecified else 704.dp)
            .fillMaxWidth()
            .onKeyEvent {
                val cancels = it.key == Key.Escape && it.type == KeyEventType.KeyDown
                if (cancels) onCancel()
                cancels
            }
            .semantics {
                contentDescription = labels.recorder
                isTraversalGroup = true
            }
            .background(colors.surfaceRaised, shape)
            .border(1.dp, colors.borderStrong, shape)
            .padding(metrics.space1),
        Arrangement.spacedBy(metrics.space2),
        Alignment.CenterVertically,
    ) {
        CfButton(onCancel, Modifier.focusRequester(focus), CfButtonVariant.Ghost, size = CfSize.Sm) { Text(labels.cancel) }
        if (recording) {
            RecordingTime(duration)
            Levels(levels, Modifier.weight(1f))
        } else {
            val failed = status == CfVoiceRecorderStatus.Unavailable
            Text(
                if (failed) labels.unavailable else labels.waiting,
                Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite },
                if (failed) colors.danger else colors.text,
                style = cfTextStyle(metrics.fontSm.small),
            )
        }
        CfIconButton(onSend, labels.send, variant = CfButtonVariant.Primary, enabled = recording) {
            Icon(CfIcons.ArrowUp, contentDescription = null)
        }
    }
}

@Composable
private fun RecordingTime(duration: Duration) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Row(horizontalArrangement = Arrangement.spacedBy(metrics.space2), verticalAlignment = Alignment.CenterVertically) {
        val style = cfTextStyle(metrics.fontSm.small).copy(fontFeatureSettings = "tnum")
        Box(Modifier.size(with(LocalDensity.current) { style.fontSize.toDp() } * 0.6f).background(colors.danger, CircleShape))
        Text(formatTime(duration), color = colors.text, style = style)
    }
}

/** The last levels stay visible in a narrow recorder. */
@Composable
private fun Levels(levels: List<Float>, modifier: Modifier) {
    val color = CofobTheme.colors.accent
    Canvas(modifier.height(28.dp * CofobTheme.metrics.densityScale)) {
        val width = 2.dp.toPx()
        val step = 5.dp.toPx()
        levels.takeLast((size.width / step).toInt()).asReversed().forEachIndexed { index, level ->
            val height = (level.coerceIn(0f, 1f) * size.height).coerceAtLeast(width)
            val x = size.width - (index + 1) * step
            drawRect(color, Offset(if (layoutDirection == LayoutDirection.Ltr) x else size.width - x, center.y - height / 2), Size(width, height))
        }
    }
}
