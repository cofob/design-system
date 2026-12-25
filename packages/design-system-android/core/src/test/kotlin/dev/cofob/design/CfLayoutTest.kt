package dev.cofob.design

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.width
import org.junit.Assert.assertTrue
import org.junit.Test

class CfLayoutTest(style: CfStyle) : StyleTest(style) {
    private fun bounds(tag: String) = rule.onNodeWithTag(tag).getUnclippedBoundsInRoot()

    private fun split(width: Dp, narrowSide: CfNarrowSide = CfNarrowSide.Stacked, position: CfSidePosition) {
        setContent {
            CfSplit(
                side = { Text("Side", Modifier.testTag("side")) },
                Modifier.requiredWidth(width),
                sidePosition = position,
                narrowSide = narrowSide,
            ) {
                Text("Content", Modifier.testTag("content"))
            }
        }
    }

    @Test
    fun splitNextToTheContent() {
        split(800.dp, position = CfSidePosition.Start)
        assertTrue(bounds("side").right < bounds("content").left)
    }

    @Test
    fun splitAtTheEnd() {
        split(800.dp, position = CfSidePosition.End)
        assertTrue(bounds("content").right < bounds("side").left)
    }

    @Test
    fun splitNarrow() {
        split(400.dp, position = CfSidePosition.Start)
        assertTrue(bounds("side").bottom < bounds("content").top)
    }

    @Test
    fun splitHidesTheSide() {
        split(400.dp, CfNarrowSide.Hidden, CfSidePosition.Start)
        rule.onNodeWithTag("side").assertDoesNotExist()
    }

    @Test
    fun containerLimitsTheWidth() {
        setContent {
            Box(Modifier.requiredWidth(1000.dp)) {
                CfContainer(size = CfContainerSize.Narrow) { Box(Modifier.testTag("content").fillMaxWidth().height(1.dp)) }
            }
        }
        val width = bounds("content").width
        assertTrue("$width", width < 900.dp)
    }

    @Test
    fun sectionTitleIsAHeading() {
        setContent { CfSection(title = "Projects") { Text("Text") } }
        rule.onNodeWithText("Projects").assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Heading))
    }
}
