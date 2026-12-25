package dev.cofob.design

import android.content.ClipboardManager
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.Clipboard
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertAll
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertRangeInfoEquals
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasStateDescription
import androidx.compose.ui.test.isNotEnabled
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import kotlin.time.Duration.Companion.seconds
import org.junit.Assert.assertEquals
import org.junit.Test
import org.robolectric.RuntimeEnvironment

class CfCopyButtonTest(style: CfStyle) : StyleTest(style) {
    private val states = mutableListOf<CfCopyState>()

    private fun copied(): String? {
        val clipboard = RuntimeEnvironment.getApplication().getSystemService(ClipboardManager::class.java)
        return clipboard.primaryClip?.getItemAt(0)?.text?.toString()
    }

    @Test
    fun copy() {
        setContent { CfCopyButton("npm install", copyResetAfter = 1.seconds, onCopyStateChange = { states += it }) }
        rule.mainClock.autoAdvance = false
        rule.onNodeWithText("Copy").performClick()
        rule.mainClock.advanceTimeBy(100)
        rule.onNodeWithText("Copied").assert(hasStateDescription("Copied to clipboard."))
        assertEquals("npm install", copied())
        rule.mainClock.advanceTimeBy(1100)
        rule.onNodeWithText("Copy").assertExists()
        assertEquals(listOf(CfCopyState.Copied, CfCopyState.Idle), states)
    }

    @Test
    fun error() {
        val broken = object : Clipboard {
            override suspend fun getClipEntry() = null
            override suspend fun setClipEntry(clipEntry: ClipEntry?) = error("No clipboard")

            @Deprecated("Part of the interface")
            override val nativeClipboard get() = error("No clipboard")
        }
        setContent {
            CompositionLocalProvider(LocalClipboard provides broken) {
                CfCopyButton("text", iconOnly = true, onCopyStateChange = { states += it })
            }
        }
        rule.mainClock.autoAdvance = false
        rule.onNodeWithContentDescription("Copy").performClick()
        rule.mainClock.advanceTimeBy(100)
        rule.onNodeWithContentDescription("Try again").assert(hasStateDescription("Could not copy to clipboard."))
        assertEquals(listOf(CfCopyState.Error), states)
    }

    @Test
    fun code() {
        setContent { CfCode("4f1c2ab", copyable = true, copyValue = "4f1c2ab9d07e") }
        rule.onNodeWithText("4f1c2ab").performClick()
        rule.runOnIdle { assertEquals("4f1c2ab9d07e", copied()) }
    }

    @Test
    fun themeToggle() {
        var mode by mutableStateOf(CfColorMode.System)
        setContent { CfThemeToggle(mode, { mode = it }) }
        val button = rule.onNode(hasClickAction())
        button.assertContentDescriptionEquals("System theme. Switch to Light theme.").performClick()
        button.assertContentDescriptionEquals("Light theme. Switch to Dark theme.").performClick()
        button.assertContentDescriptionEquals("Dark theme. Switch to System theme.")
    }

    @Test
    fun disabledButtons() {
        setContent {
            CfCopyButton("npm install", enabled = false)
            CfCopyButton("npm install", enabled = false, iconOnly = true, copyLabel = "Copy the command")
            CfThemeToggle(CfColorMode.Dark, {}, enabled = false)
        }
        rule.onAllNodes(hasClickAction()).assertCountEquals(3).assertAll(isNotEnabled())
    }

    @Test
    fun spinner() {
        rule.mainClock.autoAdvance = false
        setContent { CfSpinner(label = "Loading comments") }
        rule.onNodeWithContentDescription("Loading comments")
            .assertRangeInfoEquals(ProgressBarRangeInfo.Indeterminate)
    }
}
