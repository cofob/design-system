package dev.cofob.design.gallery

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.LosslessWebPImageIoFormat
import com.github.takahirom.roborazzi.RoborazziOptions
import com.github.takahirom.roborazzi.captureScreenRoboImage
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfStyle
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.pages.CommandPaletteCommandsExample
import dev.cofob.design.gallery.pages.ConfirmDialogDangerExample
import dev.cofob.design.gallery.pages.ContextMenuGroupsExample
import dev.cofob.design.gallery.pages.DialogConfirmExample
import dev.cofob.design.gallery.pages.DialogLongContentExample
import dev.cofob.design.gallery.pages.DrawerFooterExample
import dev.cofob.design.gallery.pages.DrawerSidesExample
import dev.cofob.design.gallery.pages.DropdownMenuGroupsExample
import dev.cofob.design.gallery.pages.DropdownMenuItemsExample
import dev.cofob.design.gallery.pages.PopoverExample
import dev.cofob.design.gallery.pages.ToastActionExample
import java.util.concurrent.TimeUnit
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowLooper

/** Opens the dialogs, menus, and toasts of the examples, and compares the whole screen with the stored images. */
@RunWith(ParameterizedRobolectricTestRunner::class)
@Config(qualifiers = "w411dp-h640dp-xhdpi-finger")
class SurfaceTest(private val surface: Surface, private val look: Look) {
    @OptIn(ExperimentalRoborazziApi::class)
    private val options = RoborazziOptions(
        recordOptions = RoborazziOptions.RecordOptions(imageIoFormat = LosslessWebPImageIoFormat()),
    )

    @get:Rule
    val rule = createComposeRule()

    @OptIn(ExperimentalRoborazziApi::class)
    @Test
    fun surface() {
        rule.setContent {
            CofobTheme(look.style, look.colorMode) {
                Box(Modifier.fillMaxSize().background(CofobTheme.colors.canvas).padding(16.dp)) { surface.content() }
            }
        }
        val opener = rule.onNodeWithText(surface.opener)
        if (surface.longPress) opener.performTouchInput { longClick() } else opener.performClick()
        rule.mainClock.advanceTimeBy(1000)
        // The layout and the first frame of the new window.
        ShadowLooper.idleMainLooper(100, TimeUnit.MILLISECONDS)
        captureScreenRoboImage("src/test/screenshots/open/${surface.name}.$look.webp", roborazziOptions = options)
    }

    class Surface(
        val name: String,
        /** Text of the button that opens the surface. */
        val opener: String,
        val longPress: Boolean = false,
        val content: @Composable () -> Unit,
    ) {
        override fun toString() = name
    }

    enum class Look(val label: String, val style: CfStyle, val colorMode: CfColorMode) {
        CofobLight("cofob.light", CfStyle.Cofob, CfColorMode.Light),
        CofobDark("cofob.dark", CfStyle.Cofob, CfColorMode.Dark),
        SystemLight("system.light", CfStyle.System, CfColorMode.Light),
        ;

        override fun toString() = label
    }

    companion object {
        private val surfaces = listOf(
            Surface("Dialog", "Delete project") { DialogConfirmExample() },
            Surface("DialogFullScreen", "Releases") { DialogLongContentExample() },
            Surface("ConfirmDialog", "Delete project") { ConfirmDialogDangerExample() },
            Surface("Drawer", "Open filters") { DrawerFooterExample() },
            Surface("DrawerEnd", "End") { DrawerSidesExample() },
            Surface("Popover", "Storage details") { PopoverExample() },
            Surface("DropdownMenu", "File") { DropdownMenuGroupsExample() },
            Surface("DropdownMenuItems", "Project actions") { DropdownMenuItemsExample() },
            Surface("ContextMenu", "Shopping list", longPress = true) { ContextMenuGroupsExample() },
            Surface("CommandPalette", "Open commands") { CommandPaletteCommandsExample() },
            Surface("Toast", "Archive note") { ToastActionExample() },
        )

        @JvmStatic
        @Parameters(name = "{0} {1}")
        fun parameters() = surfaces.flatMap { surface -> Look.entries.map { arrayOf(surface, it) } }
    }
}
