package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfSize
import dev.cofob.design.asciinema.CfAsciinemaOptions
import dev.cofob.design.asciinema.CfAsciinemaPlayer
import dev.cofob.design.asciinema.cfAsciinemaPlayerLabels
import dev.cofob.design.asciinema.rememberCfAsciinemaPlayerState
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import java.io.IOException
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.delay

/** The same recording as on design.cofob.dev. */
private val checks = """
    {"version":2,"width":72,"height":9}
    [0.05,"o","\u001b[1;36mcofob design system\u001b[0m\r\n"]
    [0.25,"o","$ npm run check\r\n"]
    [0.65,"o","\u001b[32m✓\u001b[0m semantic CSS contract\r\n"]
    [1.05,"o","\u001b[32m✓\u001b[0m Native adapter\r\n"]
    [1.35,"o","\u001b[32m✓\u001b[0m React adapter\r\n"]
    [1.65,"o","\u001b[32m✓\u001b[0m Svelte adapter\r\n"]
    [2.05,"o","\r\n\u001b[1;34mAll checks passed.\u001b[0m\r\n"]
""".trimIndent()

@Composable
fun AsciinemaPlayerExample() {
    CfAsciinemaPlayer(rememberCfAsciinemaPlayerState(checks), options = CfAsciinemaOptions(poster = "npt:2"), label = "Checks")
}

@Composable
fun AsciinemaPlayerOptionsExample() {
    CfAsciinemaPlayer(
        rememberCfAsciinemaPlayerState(checks),
        options = CfAsciinemaOptions(poster = "npt:1.5", speed = 0.5f, loop = 2),
        label = "Slow checks",
    )
}

@Composable
fun AsciinemaPlayerDataExample() {
    val recording = """
        {"version":2,"width":60,"height":4}
        [0.2,"o","$ npm test\r\n"]
        [1.2,"o","214 tests passed\r\n"]
    """.trimIndent()
    CfAsciinemaPlayer(rememberCfAsciinemaPlayerState(recording), options = CfAsciinemaOptions(poster = "npt:2"), label = "Tests")
}

@Composable
fun AsciinemaPlayerControlExample() {
    val player = rememberCfAsciinemaPlayerState(checks)
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        CfAsciinemaPlayer(player, options = CfAsciinemaOptions(controls = false, poster = "npt:0.5"), label = "Controlled checks")
        Wrap {
            CfButton(player::play, size = CfSize.Sm) { Text("Play") }
            CfButton(player::pause, size = CfSize.Sm, variant = CfButtonVariant.Secondary) { Text("Pause") }
            CfButton(player::seekToEnd, size = CfSize.Sm, variant = CfButtonVariant.Secondary) { Text("Skip to the end") }
        }
    }
}

@Composable
fun AsciinemaPlayerLoadingExample() {
    val player = rememberCfAsciinemaPlayerState(Unit) {
        delay(1.seconds)
        throw IOException()
    }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        CfAsciinemaPlayer(
            player,
            onFallbackClick = {},
            label = "Checks with a fallback",
            labels = cfAsciinemaPlayerLabels(
                loadingTitle = "Loading the recording",
                errorTitle = "Recording unavailable",
                fallbackLink = "Download the recording",
            ),
        )
        Text("Player: ${player.status}")
    }
}

val AsciinemaPlayerPage = Page(
    "AsciinemaPlayer",
    listOf(
        Example("Basic") { AsciinemaPlayerExample() },
        Example("Playback options") { AsciinemaPlayerOptionsExample() },
        Example("Inline recording") { AsciinemaPlayerDataExample() },
        Example("Control from code") { AsciinemaPlayerControlExample() },
        Example("Loading and errors") { AsciinemaPlayerLoadingExample() },
    ),
)
