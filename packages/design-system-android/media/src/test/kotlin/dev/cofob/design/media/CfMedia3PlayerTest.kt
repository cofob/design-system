package dev.cofob.design.media

import android.net.Uri
import android.os.Looper
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import dev.cofob.design.CfMediaPlayer
import java.io.File
import java.util.concurrent.TimeUnit
import kotlin.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf

@RunWith(RobolectricTestRunner::class)
class CfMedia3PlayerTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun controlsThePlayer() {
        lateinit var exoPlayer: ExoPlayer
        lateinit var player: CfMediaPlayer
        rule.setContent {
            player = rememberCfMediaPlayer(Uri.parse("file:///missing.wav")) {
                exoPlayer = this
                volume = 0f
            }
        }
        rule.runOnIdle {
            assertEquals(Player.STATE_IDLE, exoPlayer.playbackState)
            assertEquals(0f, player.volume)
            player.changeVolume(0.5f)
            player.play()
        }
        assertEquals(0.5f, exoPlayer.volume)
        assertTrue(exoPlayer.playWhenReady)
        rule.runOnIdle { player.pause() }
        rule.waitForIdle()
        assertFalse(player.playing)
        assertEquals(Duration.ZERO, player.duration)
    }

    @Test
    fun reportsABrokenFile() {
        val file = File.createTempFile("broken", ".mp4").apply { writeBytes(ByteArray(4096) { (it * 31).toByte() }) }
        lateinit var player: CfMediaPlayer
        var errors = 0
        val listener = object : Player.Listener {
            override fun onPlayerError(error: PlaybackException) {
                errors++
            }
        }
        rule.setContent { player = rememberCfMediaPlayer(Uri.fromFile(file)) { addListener(listener) } }
        rule.runOnIdle { assertFalse(player.failed) }
        // Play tries again.
        for (attempt in 1..2) {
            rule.runOnIdle { player.play() }
            rule.waitUntil(5000) {
                // The threads of ExoPlayer wait on the clock of the test.
                shadowOf(Looper.getMainLooper()).idleFor(10, TimeUnit.MILLISECONDS)
                errors == attempt
            }
            rule.runOnIdle {
                assertTrue(player.failed)
                assertFalse(player.playing)
            }
        }
    }
}
