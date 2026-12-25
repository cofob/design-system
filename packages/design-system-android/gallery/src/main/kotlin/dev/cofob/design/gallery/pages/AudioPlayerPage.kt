package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAudioPlayer
import dev.cofob.design.cfAudioPlayerLabels
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.tone
import dev.cofob.design.media.rememberCfMediaPlayer
import kotlin.time.Duration.Companion.seconds

@Composable
fun AudioPlayerExample() {
    CfAudioPlayer(rememberCfMediaPlayer(tone()))
}

@Composable
fun AudioPlayerDurationExample() {
    CfAudioPlayer(rememberCfMediaPlayer(tone()), durationHint = 2.seconds)
}

@Composable
fun AudioPlayerEventsExample() {
    val player = rememberCfMediaPlayer(tone())
    val status = when {
        player.playing -> "Playing"
        player.position == 0.seconds -> "Not started"
        player.position < player.duration -> "Paused"
        else -> "Finished"
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfAudioPlayer(player)
        Text(status)
    }
}

@Composable
fun AudioPlayerLabelsExample() {
    CfAudioPlayer(
        rememberCfMediaPlayer(tone()),
        labels = cfAudioPlayerLabels(
            play = "Abspielen",
            pause = "Pause",
            timeline = "Position",
            mute = "Stummschalten",
            unmute = "Ton einschalten",
            volume = "Lautstärke",
        ),
    )
}

@Composable
fun AudioPlayerDisabledExample() {
    CfAudioPlayer(rememberCfMediaPlayer(tone()), enabled = false)
}

@Composable
fun AudioPlayerWaveformExample() {
    CfAudioPlayer(
        rememberCfMediaPlayer(tone()),
        durationHint = 2.seconds,
        waveform = listOf(
            0.1f, 0.4f, 0.7f, 0.5f, 0.9f, 0.6f, 0.3f, 0.5f, 0.8f, 1f, 0.7f, 0.4f, 0.2f, 0.5f, 0.6f, 0.3f, 0.1f, 0.4f, 0.6f, 0.2f,
        ),
        labels = cfAudioPlayerLabels(play = "Play voice message", pause = "Pause voice message"),
    )
}

val AudioPlayerPage = Page(
    "AudioPlayer",
    listOf(
        Example("Basic") { AudioPlayerExample() },
        Example("Duration before loading") { AudioPlayerDurationExample() },
        Example("Playback events") { AudioPlayerEventsExample() },
        Example("Translated labels") { AudioPlayerLabelsExample() },
        Example("Disabled") { AudioPlayerDisabledExample() },
        Example("Voice message") { AudioPlayerWaveformExample() },
    ),
)
