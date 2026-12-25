package dev.cofob.design.gallery.pages

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCard
import dev.cofob.design.CfContextMenu
import dev.cofob.design.CfMenuGroup
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMenuItemType
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun ContextMenuExample() {
    val actions = listOf(CfMenuItem("rename", "Rename"), CfMenuItem("delete", "Delete", destructive = true))
    CfContextMenu(actions, onSelect = {}, label = "File actions") {
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("report.pdf") }
    }
}

@Composable
fun ContextMenuRowsExample() {
    var status by remember { mutableStateOf("Nothing selected") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(status)
        listOf("report.pdf" to false, "budget.csv" to true).forEach { (file, locked) ->
            val actions = listOf(
                CfMenuItem("Download", "Download $file"),
                CfMenuItem("Delete", "Delete", enabled = !locked, destructive = true),
            )
            CfContextMenu(actions, { status = "${it.id}: $file" }, "Actions for $file") {
                CfCard(Modifier.fillMaxWidth(), onClick = { status = "Opened $file" }) {
                    Text(if (locked) "$file, locked" else file)
                }
            }
        }
    }
}

@Composable
fun ContextMenuGroupsExample() {
    var pinned by remember { mutableStateOf(true) }
    val places = listOf(CfMenuItem("work", "Work"), CfMenuItem("home", "Home"))
    val actions = listOf(
        CfMenuItem("copy", "Copy", shortcut = "mod+c"),
        CfMenuItem("pinned", "Pinned", type = CfMenuItemType.Checkbox, checked = pinned),
        CfMenuItem("move", "Move to", submenu = places),
        CfMenuGroup("remove", items = listOf(CfMenuItem("delete", "Delete", destructive = true, shortcut = "Delete"))),
    )
    CfContextMenu(actions, { if (it.id == "pinned") pinned = !pinned }, "Note actions") {
        CfButton(onClick = {}, variant = CfButtonVariant.Secondary) { Text("Shopping list") }
    }
}

@Composable
fun ContextMenuPositionExample() {
    val actions = listOf(CfMenuItem("add", "Add a pin"), CfMenuItem("center", "Center the map"))
    var position by remember { mutableStateOf<Offset?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(if (position == null) "Closed" else "Open")
        Box(
            Modifier
                .fillMaxWidth()
                .height(192.dp)
                .background(CofobTheme.colors.surfaceMuted, RoundedCornerShape(CofobTheme.metrics.radiusLg))
                .semantics { contentDescription = "Map" }
                .pointerInput(Unit) { detectTapGestures { position = it } },
        ) { CfContextMenu(position, { position = null }, actions, onSelect = {}, label = "Map actions") }
    }
}

val ContextMenuPage = Page(
    "ContextMenu",
    listOf(
        Example("Basic") { ContextMenuExample() },
        Example("Items for the row") { ContextMenuRowsExample() },
        Example("Groups, shortcuts, and a submenu") { ContextMenuGroupsExample() },
        Example("Open from code") { ContextMenuPositionExample() },
    ),
)
