package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCommand
import dev.cofob.design.CfCommandGroup
import dev.cofob.design.CfCommandPalette
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay

/** A button that opens the palette. */
@Composable
private fun Opener(text: String, palette: @Composable (() -> Unit) -> Unit) {
    var open by remember { mutableStateOf(false) }
    CfButton(onClick = { open = true }) { Text(text) }
    if (open) palette { open = false }
}

@Composable
fun CommandPaletteExample() {
    val groups = listOf(
        CfCommandGroup(
            "pages",
            "Pages",
            listOf(CfCommand("components", "Components"), CfCommand("installation", "Installation")),
        ),
    )
    Opener("Go to page") { close -> CfCommandPalette(close, onSelect = {}, groups = groups) }
}

val noteCommands = listOf(
    CfCommandGroup(
        "navigation",
        "Navigation",
        listOf(CfCommand("foundations", "Foundations", keywords = listOf("color", "theme"))),
    ),
    CfCommandGroup(
        "note",
        "Note",
        listOf(
            CfCommand("new", "New note", description = "Start an empty note", shortcut = "N"),
            CfCommand("archive", "Archive", description = "Select a note first", enabled = false),
        ),
    ),
)

@Composable
fun CommandPaletteCommandsExample() {
    Opener("Open commands") { close -> CfCommandPalette(close, onSelect = {}, groups = noteCommands) }
}

@Composable
fun CommandPaletteSelectExample() {
    val groups = listOf(
        CfCommandGroup("status", "Set status", listOf(CfCommand("todo", "To do"), CfCommand("done", "Done"))),
    )
    var status by remember { mutableStateOf("To do") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Opener("Change status") { close -> CfCommandPalette(close, { status = it.label }, groups = groups) }
        Text("Status: $status")
    }
}

@Composable
fun CommandPalettePagesExample() {
    val themes = CfCommandGroup("themes", "Themes", listOf(CfCommand("light", "Light"), CfCommand("dark", "Dark")))
    val groups = listOf(
        CfCommandGroup(
            "display",
            "Display",
            listOf(CfCommand("theme", "Theme", groups = listOf(themes)), CfCommand("compact", "Compact view")),
        ),
    )
    var preference by remember { mutableStateOf("None") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Opener("Preferences") { close ->
            CfCommandPalette(close, { preference = it.label }, groups = groups, backLabel = "All commands")
        }
        Text(preference)
    }
}

private val people = listOf("Anna Berg", "Marta Costa", "Omar Haddad")

private suspend fun searchPeople(query: String): List<CfCommandGroup> {
    delay(400)
    val found = people.filter { it.contains(query, ignoreCase = true) }.map { CfCommand(it, it) }
    return if (found.isEmpty()) emptyList() else listOf(CfCommandGroup("people", "People", found))
}

@Composable
fun CommandPaletteSearchExample() {
    Opener("Find people") { close ->
        CfCommandPalette(
            close,
            onSelect = {},
            label = "People",
            placeholder = "Name",
            emptyLabel = "No people found",
            loadingLabel = "Loading people",
            errorLabel = "Could not load people",
            closeLabel = "Close people search",
            search = ::searchPeople,
        )
    }
}

val CommandPalettePage = Page(
    "CommandPalette",
    listOf(
        Example("Basic") { CommandPaletteExample() },
        Example("Command details") { CommandPaletteCommandsExample() },
        Example("Run a command") { CommandPaletteSelectExample() },
        Example("Nested pages") { CommandPalettePagesExample() },
        Example("Results from a server") { CommandPaletteSearchExample() },
    ),
)
