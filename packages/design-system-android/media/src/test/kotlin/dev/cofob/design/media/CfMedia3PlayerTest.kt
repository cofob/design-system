package dev.cofob.design.media

import android.net.Uri
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import dev.cofob.design.CfMediaPlayer
import kotlin.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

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
}
