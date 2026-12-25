package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import kotlin.time.Duration

/**
 * Playback that [CfAudioPlayer] and [CfVideoPlayer] control. The module `media` has one for Media3. Compose must see the
 * changes of the properties.
 */
@Stable
public interface CfMediaPlayer {
    public val playing: Boolean
    public val position: Duration

    /** Zero while it is not known. */
    public val duration: Duration

    /** From 0 to 1. */
    public val volume: Float

    /** Subtitles at this moment. */
    public val subtitles: String
        get() = ""

    /** After an error. [play] tries again. */
    public val failed: Boolean
        get() = false

    public fun play()

    public fun pause()

    public fun seekTo(position: Duration)

    public fun changeVolume(volume: Float)

    /** The picture of a video. */
    @Composable
    public fun Picture(modifier: Modifier) {
        Box(modifier)
    }
}

/** What both players know about a [CfMediaPlayer]. */
@Stable
internal class Playback(val player: CfMediaPlayer, private val durationHint: Duration) {
    private var previousVolume = 1f

    val duration: Duration get() = if (player.duration > Duration.ZERO) player.duration else durationHint

    /** A live stream has no duration, but it still reports the elapsed time. */
    val position: Duration
        get() = if (duration > Duration.ZERO) player.position.coerceIn(Duration.ZERO, duration) else player.position
    val muted: Boolean get() = player.volume == 0f
    val progress: Float
        get() = if (duration > Duration.ZERO) (position / duration).toFloat().coerceIn(0f, 1f) else 0f

    fun toggle() {
        if (player.playing) player.pause() else player.play()
    }

    fun seek(progress: Float) {
        if (duration > Duration.ZERO) player.seekTo(duration * progress.toDouble())
    }

    fun seekBy(time: Duration) {
        val end = if (duration > Duration.ZERO) duration else Duration.INFINITE
        player.seekTo((player.position + time).coerceIn(Duration.ZERO, end))
    }

    fun changeVolume(volume: Float) {
        val next = volume.coerceIn(0f, 1f)
        if (next > 0) previousVolume = next
        player.changeVolume(next)
    }

    fun changeVolumeBy(step: Float) {
        changeVolume((if (muted) previousVolume else player.volume) + step)
    }

    fun toggleMute() {
        if (muted) {
            player.changeVolume(previousVolume)
        } else {
            previousVolume = player.volume
            player.changeVolume(0f)
        }
    }
}

@Composable
internal fun rememberPlayback(player: CfMediaPlayer, durationHint: Duration): Playback =
    remember(player, durationHint) { Playback(player, durationHint) }

/** Such as 1:05 or 1:00:05. */
internal fun formatTime(time: Duration): String {
    val total = time.coerceAtLeast(Duration.ZERO)
    if (total.isInfinite()) return "0:00"
    return total.toComponents { hours, minutes, seconds, _ ->
        val end = seconds.toString().padStart(2, '0')
        if (hours > 0) "$hours:${minutes.toString().padStart(2, '0')}:$end" else "$minutes:$end"
    }
}

@Composable
internal fun Playback.timeText(): String =
    stringResource(R.string.cf_time_of, formatTime(position), formatTime(duration))

/** The timeline or the volume of a player. */
@Composable
internal fun MediaSlider(
    value: Float,
    onValueChange: (Float) -> Unit,
    label: String,
    text: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    rest: Color = CofobTheme.colors.borderStrong,
    track: (@Composable (Float) -> Unit)? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val state = remember { SliderState(value) }
    state.value = value
    val thumb = if (track == null) metrics.space4 else 0.dp
    Slider(
        state = state,
        onValueChange = onValueChange,
        modifier = modifier.alpha(if (enabled) 1f else 0.5f).semantics {
            contentDescription = label
            stateDescription = text
        },
        enabled = enabled,
        interactionSource = interactionSource,
        thumb = {
            Box(Modifier.height(28.dp * metrics.densityScale), Alignment.Center) {
                Box(
                    Modifier
                        .size(thumb)
                        .focusRing(interactionSource, metrics.radiusFull)
                        .background(colors.accent, CircleShape)
                        .border(2.dp, if (track == null) colors.surfaceRaised else Color.Transparent, CircleShape),
                )
            }
        },
        track = {
            if (track != null) {
                Box(Modifier.focusRing(interactionSource, metrics.radiusSm)) { track(state.value) }
            } else {
                Canvas(Modifier.fillMaxWidth().height(6.dp * metrics.densityScale)) {
                    val corner = CornerRadius(size.height / 2)
                    drawRoundRect(rest, cornerRadius = corner)
                    drawRoundRect(colors.accent, size = Size(size.width * state.value, size.height), cornerRadius = corner)
                }
            }
        },
    )
}
