package dev.cofob.design

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasStateDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.requestFocus
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Playback without a sound. */
class SilentPlayer(length: Duration = 60.seconds) : CfMediaPlayer {
    override var playing by mutableStateOf(false)
    override var position by mutableStateOf(Duration.ZERO)
    override var duration by mutableStateOf(length)
    override var volume by mutableFloatStateOf(0.8f)
    override var subtitles by mutableStateOf("")
    override var failed by mutableStateOf(false)

    override fun play() {
        failed = false
        playing = true
    }

    override fun pause() {
        playing = false
    }

    override fun seekTo(position: Duration) {
        this.position = position
    }

    override fun changeVolume(volume: Float) {
        this.volume = volume
    }
}

@OptIn(ExperimentalTestApi::class)
class CfPlayerTest(style: CfStyle) : StyleTest(style) {
    private val player = SilentPlayer()

    @Test
    fun times() {
        assertEquals("0:00", formatTime((-1).seconds))
        assertEquals("1:05", formatTime(65.9.seconds))
        assertEquals("1:00:05", formatTime(3605.seconds))
        assertEquals("0:00", formatTime(Duration.INFINITE))
    }

    @Test
    fun audio() {
        setContent { CfAudioPlayer(player) }
        rule.onNodeWithContentDescription("Play audio").performClick()
        assertTrue(player.playing)
        rule.onNodeWithContentDescription("Pause audio").performClick()
        assertFalse(player.playing)
        rule.onNodeWithContentDescription("Playback position").performSemanticsAction(SemanticsActions.SetProgress) { val _ = it(0.5f) }
        assertEquals(30.seconds, player.position)
        rule.onNodeWithContentDescription("Playback position").assert(hasStateDescription("0:30 of 1:00"))
        rule.onNodeWithContentDescription("Mute audio").performClick()
        assertEquals(0f, player.volume)
        rule.onNodeWithContentDescription("Unmute audio").performClick()
        assertEquals(0.8f, player.volume)
    }

    @Test
    fun voiceMessage() {
        setContent { CfAudioPlayer(SilentPlayer(Duration.ZERO), durationHint = 2.seconds, waveform = listOf(0.2f, 1f)) }
        rule.onNodeWithContentDescription("Playback position").assert(hasStateDescription("0:00 of 0:02"))
        rule.onNodeWithContentDescription("Volume").assertDoesNotExist()
    }

    @Test
    fun videoControls() {
        setContent { CfVideoPlayer(player, "Walk") }
        rule.onNodeWithContentDescription("Pause video").assertDoesNotExist()
        rule.onNodeWithContentDescription("Play video").performClick()
        rule.runOnIdle { player.subtitles = "Hello!" }
        rule.onNodeWithText("Hello!").assertExists()
        rule.onNodeWithContentDescription("Pause video").requestFocus()
        rule.onNodeWithContentDescription("Pause video").performKeyInput {
            pressKey(Key.K)
            pressKey(Key.M)
            pressKey(Key.DirectionRight)
        }
        assertFalse(player.playing)
        assertEquals(0f, player.volume)
        assertEquals(5.seconds, player.position)
        rule.onNodeWithContentDescription("Enter fullscreen").performClick()
        rule.onNodeWithContentDescription("Exit fullscreen").performClick()
        rule.onNodeWithContentDescription("Enter fullscreen").assertExists()
    }

    @Test
    fun controlsHideWhilePlaying() {
        rule.setContent { CofobTheme(style) { CfVideoPlayer(player, "Walk") } }
        rule.runOnIdle { player.play() }
        rule.onNodeWithContentDescription("Pause video").assertExists()
        rule.mainClock.advanceTimeBy(3500)
        rule.onNodeWithContentDescription("Pause video").assertDoesNotExist()
        rule.onNodeWithContentDescription("Walk").performTouchInput { click() }
        rule.onNodeWithContentDescription("Pause video").assertExists()
        rule.runOnIdle { player.pause() }
        rule.mainClock.advanceTimeBy(3500)
        rule.onNodeWithContentDescription("Play video").assertExists()
    }

    @Test
    fun playbackError() {
        setContent {
            Column {
                CfAudioPlayer(player)
                CfAudioPlayer(player, waveform = listOf(0.2f, 1f), labels = cfAudioPlayerLabels(error = "Message is damaged"))
                CfVideoPlayer(player, "Walk")
            }
        }
        rule.onNodeWithText("Video cannot be played").assertDoesNotExist()
        rule.runOnIdle { player.failed = true }
        for (text in listOf("Audio cannot be played", "Message is damaged", "Video cannot be played")) {
            rule.onNodeWithText(text).assert(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
        }
        rule.onNodeWithContentDescription("Play video").performClick()
        rule.onNodeWithText("Video cannot be played").assertDoesNotExist()
        rule.onNodeWithContentDescription("Pause video").assertExists()
    }

    @Test
    fun recorder() {
        val calls = mutableListOf<String>()
        var status by mutableStateOf(CfVoiceRecorderStatus.Waiting)
        setContent { CfVoiceRecorder(status, 65.seconds, listOf(0.1f, 0.9f), { calls += "send" }, { calls += "cancel" }) }
        rule.onNodeWithText("Waiting for the microphone").assertExists()
        rule.onNodeWithContentDescription("Send").assertIsNotEnabled()
        rule.runOnIdle { status = CfVoiceRecorderStatus.Recording }
        rule.onNodeWithText("1:05").assertExists()
        rule.onNodeWithContentDescription("Send").performClick()
        rule.onNodeWithText("Cancel").performKeyInput { pressKey(Key.Escape) }
        assertEquals(listOf("send", "cancel"), calls)
    }
}
