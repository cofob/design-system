package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDropdownMenu
import dev.cofob.design.CfMenuItem
import dev.cofob.design.CfSize
import dev.cofob.design.CfTree
import dev.cofob.design.CfTreeAction
import dev.cofob.design.CfTreeDirection
import dev.cofob.design.CfTreeItem
import dev.cofob.design.CfTreePlace
import dev.cofob.design.cfFindTreeMove
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import dev.cofob.design.cfMoveTreeItems
import dev.cofob.design.rememberCfTreeState

private val folder: @Composable () -> Unit = { Icon(Icons.Folder, contentDescription = null) }
private val file: @Composable () -> Unit = { Icon(Icons.File, contentDescription = null) }

private fun rename(items: List<CfTreeItem>, id: String, label: String): List<CfTreeItem> = items.map { item ->
    if (item.id == id) item.copy(label = label) else item.copy(children = item.children?.let { rename(it, id, label) })
}

@Composable
fun TreeExample() {
    CfTree(
        listOf(
            CfTreeItem(
                "src",
                "src",
                listOf(
                    CfTreeItem("components", "components", listOf(CfTreeItem("button", "Button.tsx"))),
                    CfTreeItem("app", "App.tsx"),
                ),
            ),
            CfTreeItem("public", "public", listOf(CfTreeItem("logo", "logo.svg"))),
            CfTreeItem("package", "package.json"),
        ),
        label = "Files",
        state = rememberCfTreeState(setOf("app"), setOf("src")),
    )
}

@Composable
fun TreeMultipleExample() {
    val state = rememberCfTreeState(setOf("invoices", "travel"), setOf("inbox"))
    CfTree(
        listOf(
            CfTreeItem("inbox", "Inbox", listOf(CfTreeItem("invoices", "Invoices"), CfTreeItem("travel", "Travel"))),
            CfTreeItem("drafts", "Drafts"),
            CfTreeItem("sent", "Sent"),
        ),
        label = "Folders",
        state = state,
        multiple = true,
    )
    Text("Selected: ${state.selected.joinToString().ifEmpty { "none" }}")
}

@Composable
fun TreeIconsExample() {
    CfTree(
        listOf(
            CfTreeItem(
                "documents",
                "Documents",
                listOf(
                    CfTreeItem("contract", "contract.pdf", icon = file),
                    CfTreeItem("old", "old contract.pdf", icon = file, muted = true),
                    CfTreeItem("locked", "taxes.pdf", icon = file, enabled = false),
                ),
                folder,
            ),
            CfTreeItem("photos", "Photos", listOf(CfTreeItem("lake", "lake.jpg", icon = file)), folder),
        ),
        label = "Backup",
        state = rememberCfTreeState(initiallyExpanded = setOf("documents")),
    )
}

@Composable
fun TreeExpandedExample() {
    val regions = listOf(
        CfTreeItem("europe", "Europe", listOf(CfTreeItem("frankfurt", "Frankfurt"), CfTreeItem("paris", "Paris"))),
        CfTreeItem("asia", "Asia", listOf(CfTreeItem("tokyo", "Tokyo"))),
    )
    val state = rememberCfTreeState()
    val allOpen = state.expanded.size == regions.size
    CfButton(
        { state.expanded = if (allOpen) emptySet() else regions.map { it.id }.toSet() },
        variant = CfButtonVariant.Secondary,
        size = CfSize.Sm,
    ) { Text(if (allOpen) "Close all" else "Open all") }
    CfTree(regions, label = "Regions", state = state)
}

@Composable
fun TreeRenameExample() {
    var items by remember {
        mutableStateOf(
            listOf(
                CfTreeItem("part-1", "Part one", listOf(CfTreeItem("arrival", "Arrival"), CfTreeItem("harbor", "The harbor"))),
                CfTreeItem("notes", "Notes"),
            ),
        )
    }
    val state = rememberCfTreeState(setOf("arrival"), setOf("part-1"))
    CfButton({ state.renaming = state.selected.firstOrNull() }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) {
        Text("Rename")
    }
    CfTree(
        items,
        label = "Chapters",
        state = state,
        onRename = { id, label -> items = rename(items, id, label) },
        renameLabel = "New title",
    )
}

@Composable
fun TreeMoveExample() {
    val folders = setOf("design", "texts")
    var items by remember {
        mutableStateOf(
            listOf(
                CfTreeItem(
                    "design",
                    "Design",
                    listOf(CfTreeItem("sketch", "sketch.png", icon = file), CfTreeItem("colors", "colors.json", icon = file)),
                    folder,
                ),
                CfTreeItem("texts", "Texts", listOf(CfTreeItem("readme", "readme.md", icon = file)), folder),
            ),
        )
    }
    CfTree(
        items,
        label = "Project",
        state = rememberCfTreeState(initiallyExpanded = folders),
        multiple = true,
        onMove = { items = cfMoveTreeItems(items, it) },
        canMove = { it.place != CfTreePlace.Inside || it.target in folders },
    )
}

@Composable
fun TreeMoveMenuExample() {
    var items by remember {
        mutableStateOf(
            listOf(
                CfTreeItem("album", "Album", listOf(CfTreeItem("intro", "Intro"), CfTreeItem("song", "Song"))),
                CfTreeItem("bonus", "Bonus"),
            ),
        )
    }
    val state = rememberCfTreeState(setOf("song"), setOf("album"))
    var open by remember { mutableStateOf(false) }
    Box {
        CfButton({ open = true }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Move") }
        CfDropdownMenu(
            open,
            { open = false },
            listOf(
                CfMenuItem("Up", "Move up"),
                CfMenuItem("Down", "Move down"),
                CfMenuItem("In", "Move into the item above"),
                CfMenuItem("Out", "Move out"),
            ),
            onSelect = { item ->
                cfFindTreeMove(items, state.selected, CfTreeDirection.valueOf(item.id))?.let { items = cfMoveTreeItems(items, it) }
            },
        )
    }
    CfTree(items, label = "Tracks", state = state, onMove = { items = cfMoveTreeItems(items, it) })
}

@Composable
fun TreeActionsExample() {
    var hidden by remember { mutableStateOf(setOf("wheels")) }
    val layer = { id: String, label: String, children: List<CfTreeItem>? ->
        val isHidden = id in hidden
        val visibility = CfTreeAction(
            "${if (isHidden) "Show" else "Hide"} $label",
            { Icon(if (isHidden) Icons.EyeOff else Icons.Eye, contentDescription = null) },
        ) { hidden = if (isHidden) hidden - id else hidden + id }
        CfTreeItem(id, label, children, muted = isHidden, actions = listOf(visibility))
    }
    CfTree(
        listOf(layer("car", "Car", listOf(layer("body", "Body", null), layer("wheels", "Wheels", null)))),
        label = "Layers",
        state = rememberCfTreeState(initiallyExpanded = setOf("car")),
    )
}

@Composable
fun TreeOpenExample() {
    var event by remember { mutableStateOf("No event") }
    CfTree(
        listOf(CfTreeItem("camera", "Camera"), CfTreeItem("lamp", "Lamp", listOf(CfTreeItem("bulb", "Bulb")))),
        label = "Scene",
        onOpen = { event = "Open $it" },
        onItemContextMenu = { id, _ -> event = "Menu of $id" },
    )
    Text(event)
}

val TreePage = Page(
    "Tree",
    listOf(
        Example("Basic") { TreeExample() },
        Example("Several items") { TreeMultipleExample() },
        Example("Icons and states") { TreeIconsExample() },
        Example("Open all") { TreeExpandedExample() },
        Example("New names") { TreeRenameExample() },
        Example("Moving items") { TreeMoveExample() },
        Example("Moving with a menu") { TreeMoveMenuExample() },
        Example("Buttons in rows") { TreeActionsExample() },
        Example("Double tap and long press") { TreeOpenExample() },
    ),
)
