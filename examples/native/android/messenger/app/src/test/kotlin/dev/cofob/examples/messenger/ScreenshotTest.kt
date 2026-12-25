package dev.cofob.examples.messenger

import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.github.takahirom.roborazzi.captureRoboImage
import dev.cofob.design.CfColorMode
import org.junit.Test
import org.robolectric.RuntimeEnvironment

class ScreenshotTest : AppTest() {
    private fun picture(name: String) = rule.onAllNodes(isRoot()).onFirst().captureRoboImage("src/test/screenshots/$name.webp", pictureOptions)

    @Test
    fun phoneLight() {
        start { it.copy(colorMode = CfColorMode.Light) }
        rule.onNodeWithText("Ridge walk").performClick()
        picture("phone-light")
    }

    @Test
    fun tabletDark() {
        RuntimeEnvironment.setQualifiers("w1280dp-h800dp-xhdpi")
        start { it.copy(colorMode = CfColorMode.Dark) }
        picture("tablet-dark")
    }
}
