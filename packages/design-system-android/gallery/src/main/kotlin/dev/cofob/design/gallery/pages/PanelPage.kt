package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfIconButtonSize
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfListVariant
import dev.cofob.design.CfPanel
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfSize
import dev.cofob.design.CfStatusBar
import dev.cofob.design.CfTable
import dev.cofob.design.CfTableColumn
import dev.cofob.design.CfTextField
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page

@Composable
fun PanelExample() {
    CfPanel(
        Modifier.height(192.dp),
        title = "Release notes",
        actions = {
            CfIconButton({}, "Edit notes", variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) {
                Icon(Icons.Pencil, contentDescription = null)
            }
            CfIconButton({}, "Delete notes", variant = CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) {
                Icon(Icons.Trash2, contentDescription = null)
            }
        },
    ) {
        Text("The search finds words with typing errors.")
        Text("The export writes one file for each project.")
        Text("The archive keeps deleted projects for 30 days.")
        Text("The settings page loads two times faster.")
    }
}

@Composable
fun PanelInputExample() {
    val command = rememberTextFieldState()
    CfPanel(
        Modifier.height(224.dp),
        title = "Console",
        footer = {
            CfTextField(command, Modifier.padding(8.dp), placeholder = "Command", size = CfSize.Sm)
        },
    ) {
        Text("Server started on port 4321.")
        Text("GET /index.html 200")
        Text("GET /styles.css 200")
        Text("GET /photo.webp 404")
    }
}

@Composable
fun PanelPersonExample() {
    CfPanel(
        Modifier.height(160.dp),
        title = "Ada Reyes",
        description = "Online",
        leading = { CfAvatar("Ada Reyes", size = CfSize.Sm) },
    ) { Text("The next meeting is on Monday.") }
}

@Composable
fun PanelListExample() {
    val files = listOf(
        "about.md", "blog.md", "contact.md", "index.md", "news.md", "photos.md", "projects.md", "uses.md",
    )
    val query = rememberTextFieldState()
    val found = files.filter { it.contains(query.text, ignoreCase = true) }
    CfPanel(
        Modifier.height(256.dp),
        toolbar = {
            CfSearchField(
                query,
                Modifier.weight(1f).semantics { contentDescription = "Search pages" },
                placeholder = "Search pages",
                size = CfSize.Sm,
            )
        },
        footer = { CfStatusBar { Text("${found.size} pages") } },
        scrollable = false,
    ) {
        CfList(found.map { CfListItem(it, it) }, label = "Pages", variant = CfListVariant.Plain)
    }
}

@Composable
fun PanelFillExample() {
    CfPanel(Modifier.height(256.dp), title = "Orders", padded = false, scrollable = false) {
        CfTable(
            (1041..1048).toList(),
            listOf(CfTableColumn("Number") { Text("$it") }, CfTableColumn("State") { Text("Paid") }),
            label = "Orders",
            bordered = false,
        )
    }
}

val PanelPage = Page(
    "Panel",
    listOf(
        Example("Basic") { PanelExample() },
        Example("Input at the bottom") { PanelInputExample() },
        Example("Avatar and state") { PanelPersonExample() },
        Example("List with a search field") { PanelListExample() },
        Example("Content that scrolls itself") { PanelFillExample() },
    ),
)
