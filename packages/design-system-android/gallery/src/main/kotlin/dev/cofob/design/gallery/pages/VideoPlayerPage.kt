package dev.cofob.design.gallery.pages

import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.core.net.toUri
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.Player
import dev.cofob.design.CfVideoPlayer
import dev.cofob.design.cfVideoPlayerLabels
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.lake
import dev.cofob.design.media.rememberCfMediaPlayer
import kotlin.time.Duration.Companion.seconds

@Composable
fun VideoPlayerExample() {
    CfVideoPlayer(rememberCfMediaPlayer(chris), label = "Chris waves")
}

@Composable
fun VideoPlayerCaptionExample() {
    CfVideoPlayer(
        rememberCfMediaPlayer(chris),
        label = "Animated sticker",
        caption = "A sticker from the Chris pack.",
        durationHint = 2.seconds,
    )
}

@Composable
fun VideoPlayerSubtitlesExample() {
    val item = remember {
        val text = Uri.encode("WEBVTT\n\n00:00.000 --> 00:02.000\nHello!")
        val subtitles = MediaItem.SubtitleConfiguration.Builder("data:text/vtt,$text".toUri())
            .setMimeType(MimeTypes.TEXT_VTT)
            .setLanguage("en")
            .setSelectionFlags(C.SELECTION_FLAG_DEFAULT)
            .build()
        MediaItem.Builder().setUri(chris).setSubtitleConfigurations(listOf(subtitles)).build()
    }
    CfVideoPlayer(rememberCfMediaPlayer(item), label = "Greeting", poster = lake())
}

@Composable
fun VideoPlayerAspectRatioExample() {
    CfVideoPlayer(rememberCfMediaPlayer(chris), label = "Wide video", aspectRatio = 21f / 9f)
}

@Composable
fun VideoPlayerLoopExample() {
    val player = rememberCfMediaPlayer(chris) {
        volume = 0f
        repeatMode = Player.REPEAT_MODE_ONE
    }
    CfVideoPlayer(player, label = "Silent loop")
}

@Composable
fun VideoPlayerLabelsExample() {
    CfVideoPlayer(
        rememberCfMediaPlayer(chris),
        label = "Chris winkt",
        labels = cfVideoPlayerLabels(
            play = "Abspielen",
            pause = "Pause",
            timeline = "Position",
            mute = "Stummschalten",
            unmute = "Ton einschalten",
            volume = "Lautstärke",
            fullscreen = "Vollbild",
            exitFullscreen = "Vollbild beenden",
        ),
    )
}

@Composable
fun VideoPlayerDisabledExample() {
    CfVideoPlayer(rememberCfMediaPlayer(chris), label = "Unavailable video", enabled = false)
}

private val chris: Uri get() = "https://sticks.cfb.wtf/animated-chris/001.06140375ec88.webm".toUri()

val VideoPlayerPage = Page(
    "VideoPlayer",
    listOf(
        Example("Basic") { VideoPlayerExample() },
        Example("Caption") { VideoPlayerCaptionExample() },
        Example("Poster and subtitles") { VideoPlayerSubtitlesExample() },
        Example("Aspect ratio") { VideoPlayerAspectRatioExample() },
        Example("Muted loop") { VideoPlayerLoopExample() },
        Example("Translated labels") { VideoPlayerLabelsExample() },
        Example("Disabled") { VideoPlayerDisabledExample() },
    ),
)
