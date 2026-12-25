package dev.cofob.design.asciinema

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import kotlin.time.Duration
import kotlin.time.DurationUnit

@Immutable
public class CfAsciinemaMarker(public val time: Duration, public val label: String = "")

/**
 * How a recording plays.
 *
 * @param loop how many times it plays. `Int.MAX_VALUE` does not stop.
 * @param idleTimeLimit the longest pause without output.
 * @param poster what is visible before the start, for example `npt:2` for the state after 2 seconds.
 * @param controls shows the bar with the timeline after a tap.
 * @param pauseOnMarkers stops at each of the [markers].
 */
@Immutable
public class CfAsciinemaOptions(
    public val autoPlay: Boolean = false,
    public val loop: Int = 1,
    public val startAt: Duration = Duration.ZERO,
    public val speed: Float = 1f,
    public val idleTimeLimit: Duration? = null,
    public val poster: String? = null,
    public val controls: Boolean = true,
    public val markers: List<CfAsciinemaMarker> = emptyList(),
    public val pauseOnMarkers: Boolean = false,
)

public enum class CfAsciinemaPlayerStatus { Loading, Ready, Failed }

/** State of a [CfAsciinemaPlayer]. The functions do nothing before the player is ready. */
@Stable
public class CfAsciinemaPlayerState internal constructor(internal val load: suspend () -> String) {
    public var status: CfAsciinemaPlayerStatus by mutableStateOf(CfAsciinemaPlayerStatus.Loading)
        internal set
    public var playing: Boolean by mutableStateOf(false)
        internal set

    /** In dp. */
    internal var height by mutableFloatStateOf(0f)
    internal var page: Page? = null

    public fun play() {
        page?.send("play")
    }

    public fun pause() {
        page?.send("pause")
    }

    public fun seekTo(position: Duration) {
        page?.send("seek", position.toDouble(DurationUnit.SECONDS))
    }

    public fun seekToEnd() {
        page?.send("seek", "100%")
    }

    internal fun fail() {
        status = CfAsciinemaPlayerStatus.Failed
        playing = false
    }
}

/** Plays [recording], the text of an asciicast file. */
@Composable
public fun rememberCfAsciinemaPlayerState(recording: String): CfAsciinemaPlayerState =
    remember(recording) { CfAsciinemaPlayerState { recording } }

/**
 * Plays the text that [load] returns. The package does not use the network. If [load] throws an exception, the player shows
 * an error.
 *
 * @param key a new key loads again.
 */
@Composable
public fun rememberCfAsciinemaPlayerState(key: Any?, load: suspend () -> String): CfAsciinemaPlayerState =
    remember(key) { CfAsciinemaPlayerState(load) }
