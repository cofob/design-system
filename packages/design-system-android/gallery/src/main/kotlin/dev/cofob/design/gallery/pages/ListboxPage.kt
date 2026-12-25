package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfListbox
import dev.cofob.design.CfListboxItem
import dev.cofob.design.CfMenuItem
import dev.cofob.design.cfHighlight
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

private val regions = listOf(
    CfListboxItem("frankfurt", "Frankfurt"),
    CfListboxItem("paris", "Paris"),
    CfListboxItem("tokyo", "Tokyo"),
)

@Composable
fun ListboxExample() {
    var selected by remember { mutableStateOf(setOf("frankfurt")) }
    CfListbox(regions, selected, { selected = it }, label = "Region")
}

private val people = listOf(
    CfListboxItem("mira", "Mira"),
    CfListboxItem("noor", "Noor"),
    CfListboxItem("sam", "Sam", enabled = false),
    CfListboxItem("tariq", "Tariq"),
)

@Composable
fun ListboxMultipleExample() {
    var selected by remember { mutableStateOf(setOf("mira")) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfListbox(people, selected, { selected = it }, label = "Reviewers", multiple = true)
        Text("Selected: ${selected.joinToString().ifEmpty { "none" }}")
    }
}

private fun device(name: String, backup: String, size: String, icon: ImageVector) = CfListboxItem(
    name,
    name,
    description = backup,
    leading = { Icon(icon, contentDescription = null) },
    trailing = { Text(size) },
)

@Composable
fun ListboxDetailsExample() {
    var selected by remember { mutableStateOf(setOf("Laptop")) }
    val devices = listOf(
        device("Laptop", "Last backup today", "212 GB", Icons.Laptop),
        device("Desktop", "Last backup on Monday", "1.4 TB", Icons.Monitor),
        device("Phone", "No backup", "0 GB", Icons.Smartphone),
    )
    CfListbox(devices, selected, { selected = it }, label = "Device")
}

@Composable
fun ListboxHistoryExample() {
    var selected by remember { mutableStateOf(setOf(1)) }
    val steps = listOf("Delete lamp", "Change color", "Add lamp", "Open scene").mapIndexed { index, step ->
        CfListboxItem(index, step, muted = index < selected.first(), trailing = { Text("14:0${6 - index}") })
    }
    CfListbox(steps, selected, { selected = it }, label = "History")
}

@Composable
fun ListboxOpenExample() {
    var selected by remember { mutableStateOf(emptySet<String>()) }
    var opened by remember { mutableStateOf("none") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfListbox(
            listOf(CfListboxItem("January", "January"), CfListboxItem("February", "February")),
            selected,
            { selected = it },
            label = "Reports",
            onOpen = { opened = it },
        )
        Text("Opened: $opened")
    }
}

private val mail = listOf(
    CfListboxItem(
        "ada",
        "Ada Reyes",
        description = "The drawings are ready. Can you look at the second page?",
        meta = "09:41",
        trailing = { Text("2") },
    ),
    CfListboxItem("noor", "Noor Haddad", description = "Thank you!", meta = "Mon"),
)

@Composable
fun ListboxTwoLinesExample() {
    var selected by remember { mutableStateOf(setOf("ada")) }
    CfListbox(mail, selected, { selected = it }, label = "Mail")
}

@Composable
fun ListboxMenuExample() {
    var pinned by remember { mutableStateOf(emptySet<String>()) }
    @Composable
    fun chat(name: String, text: String, time: String) = CfListboxItem(
        name,
        name,
        description = cfHighlight(text, "train"),
        leading = { CfAvatar(name, contentDescription = null) },
        trailing = if (name in pinned) ({ Icon(Icons.Pin, contentDescription = "Pinned") }) else null,
        meta = time,
        metaIcon = { Icon(Icons.CheckCheck, contentDescription = "Read") },
    )
    CfListbox(
        listOf(chat("Ada Reyes", "The train leaves at 7:45.", "09:41"), chat("Noor Haddad", "I take the next train.", "Mon")),
        emptySet(),
        {},
        label = "Chats",
        menu = { listOf(CfMenuItem("pin", if (it in pinned) "Unpin" else "Pin")) },
        onMenuSelect = { name, _ -> pinned = if (name in pinned) pinned - name else pinned + name },
    )
}

val ListboxPage = Page(
    "Listbox",
    listOf(
        Example("Basic") { ListboxExample() },
        Example("Several options") { ListboxMultipleExample() },
        Example("Leading content and details") { ListboxDetailsExample() },
        Example("History") { ListboxHistoryExample() },
        Example("Open an option") { ListboxOpenExample() },
        Example("Two lines") { ListboxTwoLinesExample() },
        Example("Menu, status, and search result") { ListboxMenuExample() },
    ),
    control = true,
)
