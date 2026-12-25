package dev.cofob.design

import androidx.compose.foundation.gestures.zoomBy
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.doubleClick
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeLeft
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import androidx.compose.ui.unit.width
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CfMediaTest(style: CfStyle) : StyleTest(style) {
    private val images = listOf("one", "two", "three").map { name ->
        CfLightboxImage(name, "Caption $name") { ColorPainter(Color.Red) }
    }

    @Test
    fun lightboxShowsOtherImages() {
        val changes = mutableListOf<Int?>()
        setContent {
            var index by remember { mutableStateOf<Int?>(0) }
            CfLightbox(images, index, {
                changes += it
                index = it
            })
        }
        rule.onNodeWithText("1 / 3").assertExists()
        rule.onNodeWithContentDescription("Previous image").assertIsNotEnabled()
        rule.onNodeWithContentDescription("Next image").performClick()
        rule.waitForIdle()
        rule.onNodeWithText("Caption two").assertExists()
        rule.onNodeWithContentDescription("Close").performClick()
        rule.waitForIdle()
        rule.onNodeWithText("2 / 3").assertDoesNotExist()
        assertEquals(listOf(1, null), changes)
    }

    @Test
    fun lightboxZooms() {
        setContent { CfLightbox(images.take(1), 0, {}) }
        val image = rule.onNodeWithContentDescription("one")
        val actions = image.fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertEquals(listOf("Zoom in", "Zoom out"), actions.map { it.label })
        image.performTouchInput { doubleClick(center) }
        rule.waitForIdle()
        // A large image takes the gesture, so it does not go to an other page.
        image.performTouchInput { swipeLeft() }
        rule.onNodeWithText("Caption one").assertExists()
    }

    @Test
    fun zoomKeepsTheEdgesOutside() {
        val zoom = ZoomState()
        zoom.size = Size(100f, 200f)
        zoom.transform(Offset(50f, 100f), 2f, Offset(500f, -500f))
        assertEquals(2f, zoom.scale)
        assertEquals(Offset(50f, -100f), zoom.offset)
        // The point under the fingers stays.
        zoom.reset()
        zoom.transform(Offset(25f, 100f), 2f, Offset.Zero)
        assertEquals(Offset(25f, 0f), zoom.offset)
        zoom.zoomBy(0.1f)
        assertEquals(1f, zoom.scale)
        assertEquals(Offset.Zero, zoom.offset)
    }

    @Test
    fun aPostCardIsOneButton() {
        var clicks = 0
        setContent { CfPostCard(CfPost("Backups", published = "2 July"), { clicks++ }) }
        rule.onNodeWithText("Published 2 July").performClick()
        rule.onNodeWithText("Backups").assertHasClickAction()
        assertEquals(1, clicks)
    }

    @Test
    fun gridColumns() {
        setContent {
            Column {
                CfMediaGrid(Modifier.width(600.dp)) { repeat(2) { CfMediaGridItem(ColorPainter(Color.Red), "wide $it") } }
                CfMediaGrid(Modifier.width(300.dp), CfMediaGridVariant.Tiles, minTileWidth = 90.dp) {
                    repeat(4) { CfMediaGridItem(Modifier.testTag("tile $it")) {} }
                }
            }
        }
        val tiles = List(4) { rule.onNodeWithTag("tile $it").getUnclippedBoundsInRoot() }
        assertEquals(tiles[0].top, tiles[2].top)
        assertTrue(tiles[3].top > tiles[2].top)
        assertEquals(tiles[0].width.value, tiles[0].height.value, 0.6f)
    }
}
