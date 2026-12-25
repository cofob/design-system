package dev.cofob.examples.messenger.dialogs

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfConfirmDialog
import dev.cofob.design.CfDensity
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfDialog
import dev.cofob.design.CfFieldset
import dev.cofob.design.CfKbd
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSize
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTextField
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfFormatBytes
import dev.cofob.design.stickers.CfAnimatedStickerToggle
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.chats.IconAction
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.Settings
import dev.cofob.examples.messenger.shortcuts

@Composable
fun SettingsDialog(app: App, state: MessengerState, onClose: () -> Unit) {
    val messenger = app.messenger
    CfDialog(onClose, "Settings", fullScreenOnPhone = true) {
        Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space5)) {
            Appearance(state.settings, messenger::updateSettings)
            Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
                Notifications(app, state.settings)
                CfAnimatedStickerToggle(
                    checked = state.settings.animations,
                    onCheckedChange = { on -> messenger.updateSettings { it.copy(animations = on) } },
                )
                CfSwitch(
                    state.settings.activity,
                    { on -> messenger.updateSettings { it.copy(activity = on) } },
                    "Answers of the other people",
                )
            }
            Folders(app, state)
            CfFieldset("Shortcuts") {
                CfDescriptionList(
                    shortcuts.map { CfDescription(it.label) { CfKbd(*it.keys.toTypedArray()) } },
                    sideBySide = true,
                    alignEnd = true,
                )
            }
            Storage(app, onClose)
        }
    }
}

@Composable
private fun Appearance(settings: Settings, onChange: ((Settings) -> Settings) -> Unit) {
    val styles = listOf(CfOption(false, "cofob"), CfOption(true, "Material"))
    CfSegmentedControl(styles, settings.systemStyle, { value -> onChange { it.copy(systemStyle = value) } }, "Style", fullWidth = true, size = CfSize.Sm)
    val modes = CfColorMode.entries.map { CfOption(it, it.name) }
    CfSegmentedControl(modes, settings.colorMode, { value -> onChange { it.copy(colorMode = value) } }, "Theme", fullWidth = true, size = CfSize.Sm)
    val densities = CfDensity.entries.map { CfOption(it, it.name) }
    CfSegmentedControl(densities, settings.density, { value -> onChange { it.copy(density = value) } }, "Density", fullWidth = true, size = CfSize.Sm)
}

@Composable
private fun Notifications(app: App, settings: Settings) {
    fun set(on: Boolean) = app.messenger.updateSettings { it.copy(notify = on) }
    val request = rememberLauncherForActivityResult(RequestPermission()) { allowed ->
        set(allowed)
        if (!allowed) app.toasts.show("The system does not permit notifications", tone = CfTone.Warning)
    }
    CfSwitch(settings.notify && app.notifications.allowed, { on ->
        if (on && !app.notifications.allowed) {
            request.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            set(on)
        }
    }, "Notifications")
}

@Composable
private fun Folders(app: App, state: MessengerState) = CfFieldset("Folders") {
    val name = rememberTextFieldState()
    val add = {
        val text = name.text.trim().toString()
        if (text.isNotEmpty()) app.messenger.addFolder(text)
        name.clearText()
    }
    if (state.folders.isNotEmpty()) {
        CfDescriptionList(
            state.folders.map { folder ->
                CfDescription(folder.name, detail = "${folder.chats.size} chats") {
                    IconAction("Delete the folder ${folder.name}", R.drawable.ic_trash_2) { app.messenger.removeFolder(folder.id) }
                }
            },
            sideBySide = true,
            alignEnd = true,
        )
    }
    CfTextField(
        name,
        label = "New folder",
        maxLength = 24,
        trailing = { IconAction("Add folder", R.drawable.ic_plus, onClick = add) },
        onKeyboardAction = { add() },
    )
}

@Composable
private fun Storage(app: App, onClose: () -> Unit) = CfFieldset("Storage") {
    val size by produceState(0L to 0L) { value = app.messenger.measure() }
    CfDescriptionList(
        listOf(CfDescription("Messages", cfFormatBytes(size.first)), CfDescription("Files", cfFormatBytes(size.second))),
        sideBySide = true,
        alignEnd = true,
    )
    var asking by remember { mutableStateOf(false) }
    CfButton({ asking = true }, variant = CfButtonVariant.Danger, size = CfSize.Sm) { Text("Delete all changes") }
    if (asking) {
        CfConfirmDialog(
            { asking = false },
            {
                app.messenger.reset()
                app.navigator.close()
                onClose()
            },
            "Delete all changes?",
            description = "The chats start again with the first data.",
            tone = CfTone.Danger,
            confirmLabel = "Delete",
        )
    }
}
