package dev.cofob.design.media

import android.net.Uri
import android.view.TextureView
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.LifecycleStartEffect
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.common.VideoSize
import androidx.media3.common.text.CueGroup
import androidx.media3.exoplayer.ExoPlayer
import dev.cofob.design.CfMediaPlayer
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlinx.coroutines.delay

/**
 * Plays a file with ExoPlayer for a `CfAudioPlayer` or a `CfVideoPlayer`. It loads the file at the first play, pauses while
 * the application is in the background, and takes the audio focus. The application needs the permission `INTERNET` for files
 * from the network.
 *
 * @param mediaItem the file, with its subtitles.
 * @param configure for example sets `repeatMode` or `volume`.
 */
@Composable
public fun rememberCfMediaPlayer(mediaItem: MediaItem, configure: ExoPlayer.() -> Unit = {}): CfMediaPlayer {
    val context = LocalContext.current
    val player = remember(mediaItem) {
        ExoPlayer.Builder(context).build().apply {
            setAudioAttributes(AudioAttributes.DEFAULT, true)
            setHandleAudioBecomingNoisy(true)
            setMediaItem(mediaItem)
            configure()
        }
    }
    DisposableEffect(player) { onDispose { player.release() } }
    LifecycleStartEffect(player) { onStopOrDispose { player.pause() } }
    return rememberCfMediaPlayer(player)
}

/** Plays the file at [uri]. */
@Composable
public fun rememberCfMediaPlayer(uri: Uri, configure: ExoPlayer.() -> Unit = {}): CfMediaPlayer =
    rememberCfMediaPlayer(remember(uri) { MediaItem.fromUri(uri) }, configure)

/** Controls a player of the application, for example a `MediaController` for playback in the background. */
@Composable
public fun rememberCfMediaPlayer(player: Player): CfMediaPlayer {
    val state = remember(player) { Media3Player(player) }
    DisposableEffect(state) {
        player.addListener(state)
        state.update()
        onDispose { player.removeListener(state) }
    }
    LaunchedEffect(state, state.playing) {
        while (state.playing) {
            withFrameMillis { state.update() }
            delay(POSITION_INTERVAL)
        }
    }
    return state
}

/** Often enough for the timeline, without a new frame each time. */
private const val POSITION_INTERVAL = 100L

@Stable
private class Media3Player(private val player: Player) : CfMediaPlayer, Player.Listener {
    override var playing: Boolean by mutableStateOf(player.playWhenReady)
        private set
    override var position: Duration by mutableStateOf(player.currentPosition.milliseconds)
        private set
    override var duration: Duration by mutableStateOf(Duration.ZERO)
        private set
    override var volume: Float by mutableFloatStateOf(player.volume)
        private set
    override var subtitles: String by mutableStateOf("")
        private set
    override var failed: Boolean by mutableStateOf(player.playerError != null)
        private set
    private var ratio by mutableFloatStateOf(0f)

    override fun onEvents(player: Player, events: Player.Events) = update()

    override fun onVideoSizeChanged(videoSize: VideoSize) {
        val height = videoSize.height
        ratio = if (height == 0) 0f else videoSize.width * videoSize.pixelWidthHeightRatio / height
    }

    override fun onCues(cueGroup: CueGroup) {
        subtitles = cueGroup.cues.mapNotNull { it.text }.joinToString("\n")
    }

    fun update() {
        playing = player.playWhenReady && player.playbackState != Player.STATE_IDLE && player.playbackState != Player.STATE_ENDED
        position = player.currentPosition.milliseconds
        duration = player.duration.takeIf { it != C.TIME_UNSET }?.milliseconds ?: Duration.ZERO
        volume = player.volume
        failed = player.playerError != null
    }

    override fun play() {
        // Also a new try after an error.
        if (player.playbackState == Player.STATE_IDLE) player.prepare()
        if (player.playbackState == Player.STATE_ENDED) player.seekToDefaultPosition()
        player.play()
    }

    override fun pause() = player.pause()

    override fun seekTo(position: Duration) {
        player.seekTo(position.inWholeMilliseconds)
        update()
    }

    override fun changeVolume(volume: Float) {
        player.volume = volume
    }

    @Composable
    override fun Picture(modifier: Modifier) {
        val video = if (ratio > 0f) Modifier.aspectRatio(ratio) else Modifier.fillMaxSize()
        Box(modifier, Alignment.Center) {
            AndroidView(
                { context -> TextureView(context).also(player::setVideoTextureView) },
                video,
                onRelease = player::clearVideoTextureView,
            )
        }
    }
}
