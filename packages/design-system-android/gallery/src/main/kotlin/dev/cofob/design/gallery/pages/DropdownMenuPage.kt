package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfMenuEntry
import dev.cofob.design.CfMenuGroup
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfMenuItemType
import dev.cofob.design.CfPlacement
import dev.cofob.design.CfSize
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.label

@Composable
fun DropdownMenuExample() {
    val actions = listOf(CfMenuItem("edit", "Edit"), CfMenuItem("duplicate", "Duplicate"))
    var open by remember { mutableStateOf(false) }
    Box {
        CfButton(onClick = { open = true }) { Text("Note actions") }
        CfDropdownMenu(open, { open = false }, actions, onSelect = {})
    }
}

/** A button with a menu, for the examples below. */
@Composable
private fun MenuButton(
    text: String,
    items: List<CfMenuEntry>,
    placement: CfPlacement = CfPlacement.Bottom,
    size: CfSize = CfSize.Md,
    onSelect: (CfMenuItem) -> Unit = {},
) {
    var open by remember { mutableStateOf(false) }
    Box {
        CfButton(onClick = { open = true }) { Text(text) }
        CfDropdownMenu(open, { open = false }, items, onSelect, placement = placement, size = size)
    }
}

@Composable
fun DropdownMenuItemsExample() {
    val actions = listOf(
        CfMenuItem("history", "View history"),
        CfMenuItem("restore", "Restore", enabled = false),
        CfMenuItem("delete", "Delete", destructive = true),
    )
    MenuButton("Project actions", actions)
}

val fileMenu = listOf(
    CfMenuGroup(
        "edit-group",
        "Edit",
        listOf(
            CfMenuItem("rename", "Rename", { Icon(Icons.Pencil, contentDescription = null) }, shortcut = "F2"),
            CfMenuItem("copy", "Copy", { Icon(Icons.Copy, contentDescription = null) }, shortcut = "mod+c"),
        ),
    ),
    CfMenuGroup(
        "export-group",
        "Export",
        listOf(CfMenuItem("download", "Download", { Icon(Icons.Download, contentDescription = null) })),
    ),
    CfMenuItem("delete", "Delete", destructive = true),
)

@Composable
fun DropdownMenuGroupsExample() {
    MenuButton("File", fileMenu)
}

@Composable
fun DropdownMenuSubmenuExample() {
    val formats = listOf(CfMenuItem("pdf", "PDF"), CfMenuItem("csv", "CSV"))
    val actions = listOf(
        CfMenuItem("copy-link", "Copy link"),
        CfMenuItem("export", "Export", submenu = formats),
        CfMenuItem("print", "Print"),
    )
    MenuButton("Share", actions)
}

@Composable
fun DropdownMenuCheckboxExample() {
    var visible by remember { mutableStateOf(listOf("Size")) }
    val columns = listOf("Size", "Owner").map {
        CfMenuItem(it, it, type = CfMenuItemType.Checkbox, checked = it in visible, keepOpen = true)
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Visible columns: ${visible.joinToString().ifEmpty { "none" }}")
        MenuButton("Columns", columns) { visible = if (it.id in visible) visible - it.id else visible + it.id }
    }
}

@Composable
fun DropdownMenuRadioExample() {
    var density by remember { mutableStateOf("Compact") }
    val densities = listOf("Compact", "Comfortable").map {
        CfMenuItem(it, it, type = CfMenuItemType.Radio, checked = it == density)
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Density: $density")
        MenuButton("View", listOf(CfMenuGroup("density", "Density", densities))) { density = it.id }
    }
}

@Composable
fun DropdownMenuPlacementExample() {
    val formats = listOf(CfMenuItem("pdf", "PDF"), CfMenuItem("csv", "CSV"))
    Wrap {
        CfPlacement.entries.forEach { MenuButton(it.name, formats, placement = it) }
    }
}

@Composable
fun DropdownMenuSizesExample() {
    val views = listOf(CfMenuItem("list", "List"), CfMenuItem("board", "Board"))
    Wrap {
        CfSize.entries.forEach { MenuButton(it.label, views, size = it) }
    }
}

@Composable
fun DropdownMenuTableRowExample() {
    val actions = listOf(CfMenuItem("download", "Download"), CfMenuItem("rename", "Rename"))
    CfTable(
        listOf("report.pdf", "budget.csv"),
        listOf(
            CfTableColumn("File") { Text(it) },
            CfTableColumn("Actions", width = 88.dp) { file ->
                var open by remember { mutableStateOf(false) }
                Box {
                    CfIconButton({ open = true }, "Actions for $file") { Icon(Icons.Ellipsis, contentDescription = null) }
                    CfDropdownMenu(open, { open = false }, actions, onSelect = {})
                }
            },
        ),
        label = "Files",
        verticalAlignment = Alignment.CenterVertically,
    )
}

val DropdownMenuPage = Page(
    "DropdownMenu",
    listOf(
        Example("Basic") { DropdownMenuExample() },
        Example("Disabled and destructive items") { DropdownMenuItemsExample() },
        Example("Groups, icons, and shortcuts") { DropdownMenuGroupsExample() },
        Example("Submenu") { DropdownMenuSubmenuExample() },
        Example("Checkbox items") { DropdownMenuCheckboxExample() },
        Example("Radio items") { DropdownMenuRadioExample() },
        Example("Placement") { DropdownMenuPlacementExample() },
        Example("Sizes") { DropdownMenuSizesExample() },
        Example("In a table row") { DropdownMenuTableRowExample() },
    ),
)
