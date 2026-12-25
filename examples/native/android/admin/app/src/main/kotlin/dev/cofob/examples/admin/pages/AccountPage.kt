package dev.cofob.examples.admin.pages

import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCheckboxGroup
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfCombobox
import dev.cofob.design.CfDensity
import dev.cofob.design.CfOption
import dev.cofob.design.CfSegmentedControl
import dev.cofob.design.CfSelect
import dev.cofob.design.CfSlider
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTextField
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.clock
import dev.cofob.examples.admin.components.Grid
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Page
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.plainText
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.data.Member
import dev.cofob.examples.admin.data.NotificationKind
import dev.cofob.examples.admin.pages.members.isEmail
import dev.cofob.examples.admin.server.CURRENT_MEMBER
import dev.cofob.examples.admin.store.Store
import dev.cofob.examples.admin.store.locales
import dev.cofob.examples.admin.store.updateMember
import java.time.ZoneId

private const val MAX_DELAY = 3000f

@Composable
fun AccountPage(app: App) = Page(app, "Account") {
    val store = app.store
    Grid(
        448.dp,
        items = listOf(
            { Section("Profile") { Loaded("profile", store.members) { list -> list.find { it.id == CURRENT_MEMBER }?.let { Profile(store, it) } } } },
            { Section("Display") { Display(store) } },
            { Section("Notifications and keyboard") { Behavior(store) } },
            { Section("Simulated network", description = "This demo has no server. The app simulates one.") { Network(store) } },
        ),
    )
}

@Composable
private fun Profile(store: Store, member: Member) {
    val name = rememberTextFieldState(member.name)
    val email = rememberTextFieldState(member.email)
    var checked by rememberSaveable { mutableStateOf(false) }
    val submit = rememberSubmit()
    val changed = member.copy(name = name.text.trim().toString(), email = email.text.trim().toString())
    val nameError = if (changed.name.isEmpty()) "Enter your name." else null
    val emailError = if (isEmail(changed.email)) null else "Enter an address such as ines@example.com."

    CfTextField(
        name,
        Modifier.semantics { contentType = ContentType.PersonFullName },
        label = "Name",
        required = true,
        error = nameError.takeIf { checked },
    )
    CfTextField(
        email,
        Modifier.semantics { contentType = ContentType.EmailAddress },
        label = "Email",
        required = true,
        error = emailError.takeIf { checked },
        keyboardOptions = plainText.copy(keyboardType = KeyboardType.Email),
    )
    CfButton({
        checked = true
        if (nameError == null && emailError == null) {
            submit.run { if (store.updateMember(changed)) store.show("Profile saved", tone = CfTone.Success) }
        }
    }, loading = submit.pending) { Text("Save") }
}

@Composable
private fun Display(store: Store) {
    val settings = store.settings
    val format = LocalFormat.current
    val styles = listOf(CfOption(false, "cofob"), CfOption(true, "Material"))
    CfSegmentedControl(styles, settings.systemStyle, { value -> store.updateSettings { it.copy(systemStyle = value) } }, "Style")
    val themes = listOf(CfColorMode.Light, CfColorMode.Dark, CfColorMode.System).map { CfOption(it, it.name) }
    CfSegmentedControl(themes, settings.colorMode, { value -> store.updateSettings { it.copy(colorMode = value) } }, "Theme")
    val densities = CfDensity.entries.map { CfOption(it, it.name) }
    CfSegmentedControl(densities, settings.density, { value -> store.updateSettings { it.copy(density = value) } }, "Density")
    val languages = locales.map { (id, name) -> CfOption(id, name) }
    CfSelect(languages, settings.locale, { value -> store.updateSettings { it.copy(locale = value) } }, label = "Numbers and dates")
    val zones = remember { ZoneId.getAvailableZoneIds().filter { '/' in it || it == "UTC" }.sorted().map { CfOption(it, it.replace('_', ' ')) } }
    CfCombobox(zones, settings.timeZone, { zone -> if (zone != null) store.updateSettings { it.copy(timeZone = zone) } }, "Time zone")
    MutedText("${format.dateTime(clock.millis())}, ${format.number(1_234_567.89)}, ${format.bytes(1_530_000_000)}")
}

@Composable
private fun Behavior(store: Store) {
    val settings = store.settings
    CfCheckboxGroup(
        NotificationKind.entries.map { CfOption(it, it.name, it.description) },
        settings.notifications,
        { value -> store.updateSettings { it.copy(notifications = value) } },
        "Show notifications about",
    )
    CfSwitch(
        settings.singleKeyShortcuts,
        { value -> store.updateSettings { it.copy(singleKeyShortcuts = value) } },
        "Shortcuts with single keys",
        description = "Such as G then S for the services. Press ? for the list.",
    )
}

@Composable
private fun Network(store: Store) {
    val settings = store.settings
    val format = LocalFormat.current
    CfSwitch(
        settings.failing,
        { value -> store.updateSettings { it.copy(failing = value) } },
        "All requests fail",
        description = "Each change goes back to the old value. Pages that are not loaded show an error.",
    )
    CfSlider(
        settings.delay.toFloat(),
        { value -> store.updateSettings { it.copy(delay = value.toInt()) } },
        "Time of each request",
        valueRange = 0f..MAX_DELAY,
        step = 100f,
        formatValue = { "${format.number(it.toInt())} ms" },
    )
}
