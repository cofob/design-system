package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlin.time.Duration

/** Names of the parts of a [CfAudioPlayer] for screen readers, and the visible text after an error. */
@Immutable
public class CfAudioPlayerLabels(
    public val play: String,
    public val pause: String,
    public val timeline: String,
    public val mute: String,
    public val unmute: String,
    public val volume: String,
    public val error: String,
)

@Composable
public fun cfAudioPlayerLabels(
    play: String = stringResource(R.string.cf_play_audio),
    pause: String = stringResource(R.string.cf_pause_audio),
    timeline: String = stringResource(R.string.cf_playback_position),
    mute: String = stringResource(R.string.cf_mute_audio),
    unmute: String = stringResource(R.string.cf_unmute_audio),
    volume: String = stringResource(R.string.cf_volume),
    error: String = stringResource(R.string.cf_audio_error),
): CfAudioPlayerLabels = CfAudioPlayerLabels(play, pause, timeline, mute, unmute, volume, error)

/**
 * Controls for audio.
 *
 * @param durationHint the length until the player knows it.
 * @param waveform levels of a voice message from 0 to 1. They replace the timeline, and the player has no volume.
 */
@Composable
public fun CfAudioPlayer(
    player: CfMediaPlayer,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    durationHint: Duration = Duration.ZERO,
    waveform: List<Float>? = null,
    labels: CfAudioPlayerLabels = cfAudioPlayerLabels(),
) {
    val playback = rememberPlayback(player, durationHint)
    // The time runs from left to right in each language.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        if (waveform != null) {
            VoiceMessage(playback, waveform, enabled, labels, modifier)
        } else {
            FullPlayer(playback, enabled, labels, modifier)
        }
    }
}

@Composable
private fun FullPlayer(playback: Playback, enabled: Boolean, labels: CfAudioPlayerLabels, modifier: Modifier) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    val player = playback.player
    Column(
        modifier
            .fillMaxWidth()
            .background(colors.surfaceMuted, shape)
            .border(1.dp, colors.border, shape)
            .padding(horizontal = metrics.space1),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            PlayerButton(if (player.playing) CfIcons.Pause else CfIcons.Play, if (player.playing) labels.pause else labels.play, enabled) {
                playback.toggle()
            }
            MediaSlider(
                playback.progress,
                playback::seek,
                labels.timeline,
                playback.timeText(),
                Modifier.weight(1f).padding(end = metrics.space2),
                enabled,
            )
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            PlayerButton(if (playback.muted) CfIcons.VolumeX else CfIcons.Volume2, if (playback.muted) labels.unmute else labels.mute, enabled) {
                playback.toggleMute()
            }
            MediaSlider(
                player.volume,
                playback::changeVolume,
                labels.volume,
                formatPercent(player.volume),
                Modifier.weight(1f),
                enabled,
            )
            Text(
                "${formatTime(playback.position)} / ${formatTime(playback.duration)}",
                Modifier.padding(horizontal = metrics.space2).clearAndSetSemantics {},
                colors.textMuted,
                maxLines = 1,
                style = timeStyle(),
            )
        }
        if (player.failed) Box(Modifier.padding(start = metrics.space2, end = metrics.space2, bottom = metrics.space2)) { ErrorText(labels.error) }
    }
}

@Composable
internal fun timeStyle(): TextStyle =
    cfTextStyle(CofobTheme.metrics.fontXs.small, lineHeight = 1f).copy(fontFamily = FontFamily.Monospace)

@Composable
private fun PlayerButton(icon: ImageVector, label: String, enabled: Boolean, onClick: () -> Unit) {
    CfIconButton(onClick, label, variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm, enabled = enabled) {
        Icon(icon, contentDescription = null, Modifier.size(CofobTheme.metrics.icon4), if (enabled) CofobTheme.colors.text else LocalContentColor.current)
    }
}

@Composable
private fun VoiceMessage(
    playback: Playback,
    levels: List<Float>,
    enabled: Boolean,
    labels: CfAudioPlayerLabels,
    modifier: Modifier,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val player = playback.player
    val interactionSource = remember { MutableInteractionSource() }
    Column(modifier.widthIn(min = 224.dp).fillMaxWidth()) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(metrics.space2),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                Modifier
                    .clickable(interactionSource, clickIndication(), enabled, role = Role.Button) { playback.toggle() }
                    .semantics { contentDescription = if (player.playing) labels.pause else labels.play }
                    .minimumInteractiveComponentSize()
                    .focusRing(interactionSource, metrics.radiusFull)
                    .alpha(if (enabled) 1f else 0.5f)
                    .background(if (interactionSource.isHighlighted()) colors.accentHover else colors.accent, CircleShape)
                    .size(metrics.controlHeightSm),
                Alignment.Center,
            ) {
                val icon = if (player.playing) CfIcons.Pause else CfIcons.Play
                Icon(icon, contentDescription = null, Modifier.size(metrics.icon4), colors.accentContrast)
            }
            MediaSlider(
                playback.progress,
                playback::seek,
                labels.timeline,
                playback.timeText(),
                Modifier.weight(1f),
                enabled,
                track = { Waveform(levels, it) },
            )
            // A short recording shows its length until it plays.
            val time = if (!player.playing && player.position <= Duration.ZERO) playback.duration else player.position
            Text(formatTime(time), Modifier.clearAndSetSemantics {}, colors.textMuted, style = timeStyle())
        }
        if (player.failed) ErrorText(labels.error)
    }
}

@Composable
private fun Waveform(levels: List<Float>, progress: Float) {
    val colors = CofobTheme.colors
    Canvas(Modifier.fillMaxWidth().height(28.dp * CofobTheme.metrics.densityScale)) {
        val width = 2.dp.toPx()
        val step = size.width / levels.size.coerceAtLeast(1)
        fun bars(color: Color) = levels.forEachIndexed { index, level ->
            val x = (index + 0.5f) * step
            val height = (level.coerceIn(0f, 1f) * (size.height - width)).coerceAtLeast(0.1f) / 2
            drawLine(color, Offset(x, center.y - height), Offset(x, center.y + height), width, StrokeCap.Round)
        }
        bars(colors.borderStrong)
        clipRect(right = size.width * progress) { bars(colors.accent) }
    }
}
