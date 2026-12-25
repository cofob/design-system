package dev.cofob.design.asciinema

import android.content.Context
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ApplicationProvider
import dev.cofob.design.CfDensity
import dev.cofob.design.CfStyle
import dev.cofob.design.StyleTest
import java.io.IOException
import kotlin.time.Duration.Companion.seconds
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CfAsciinemaPlayerTest(style: CfStyle) : StyleTest(style) {
    private val assets get() = ApplicationProvider.getApplicationContext<Context>().assets

    @Test
    fun onlyTheFilesOfTheModuleAndTheRecording() {
        fun load(path: String) = pageResponse(assets, "text", "https://cofob-asciinema.invalid/$path")
        assertEquals("text/html", load("index.html").mimeType)
        assertTrue(load("player.js").data.readBytes().size > 100_000)
        assertEquals("text", load("recording").data.reader().readText())
        assertEquals(404, load("../secret").statusCode)
        assertEquals(404, pageResponse(assets, "text", "https://example.com/index.html").statusCode)
        assertEquals(404, pageResponse(assets, "text", "file:///android_asset/cofob-asciinema/index.html").statusCode)
    }

    @Test
    fun optionsForThePage() {
        val options = CfAsciinemaOptions(
            loop = Int.MAX_VALUE,
            startAt = 1.5.seconds,
            poster = "npt:2",
            controls = false,
            markers = listOf(CfAsciinemaMarker(3.seconds, "Tests")),
        )
        val message = startMessage("Checks", options, PageStyle(dark = true, CfDensity.Dense))
        assertEquals("""{"theme":"dark","density":"dense"}""", message.getJSONObject("style").toString())
        assertEquals(
            """{"autoPlay":false,"loop":true,"startAt":1.5,"speed":1,"poster":"npt:2","controls":false,""" +
                """"markers":[[3,"Tests"]],"pauseOnMarkers":false}""",
            message.getJSONObject("options").toString(),
        )
    }

    @Test
    fun showsAnErrorAndTheLink() {
        var opened = 0
        lateinit var state: CfAsciinemaPlayerState
        setContent {
            state = rememberCfAsciinemaPlayerState(null) { throw IOException() }
            CfAsciinemaPlayer(state, onFallbackClick = { opened++ })
        }
        rule.onNodeWithText("Player failed to load").assertIsDisplayed()
        rule.onNodeWithText("Open recording").performClick()
        assertEquals(1, opened)
        assertEquals(CfAsciinemaPlayerStatus.Failed, state.status)
    }

    @Test
    fun showsTheLoadingTitleFirst() {
        setContent { CfAsciinemaPlayer(rememberCfAsciinemaPlayerState("")) }
        rule.onNodeWithText("Terminal recording").assertIsDisplayed()
    }
}
