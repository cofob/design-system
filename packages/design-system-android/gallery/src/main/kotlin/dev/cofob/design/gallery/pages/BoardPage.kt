package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfBoard
import dev.cofob.design.CfBoardArea
import dev.cofob.design.CfBoardColumn
import dev.cofob.design.CfBoardItem
import dev.cofob.design.CfHue
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfBoardLabels
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.cfMoveBoardColumns
import dev.cofob.design.cfMoveBoardItems

@Composable
fun BoardExample() {
    var columns by remember {
        mutableStateOf(
            listOf(
                CfBoardColumn("open", "Open", listOf(CfBoardItem("tent", "Buy a tent"), CfBoardItem("map", "Print the map"))),
                CfBoardColumn("active", "In progress", listOf(CfBoardItem("train", "Book the train"))),
                CfBoardColumn("done", "Done", emptyList()),
            ),
        )
    }
    CfBoard(columns, onMove = { columns = cfMoveBoardItems(columns, it) }, emptyLabel = "No tasks")
}

@Composable
fun BoardLinksExample() {
    fun issue(id: String, label: String, details: String) = CfBoardItem(id, label, onClick = {}) {
        Text(details, color = CofobTheme.colors.textMuted, style = CfTypography.textSm)
    }
    var columns by remember {
        val review = listOf(
            issue("42", "Dark theme", "Mira, Due on Monday"),
            issue("57", "Faster search", "Noor, Due on Friday"),
        )
        mutableStateOf(
            listOf(
                CfBoardColumn("review", "Review", review),
                CfBoardColumn("released", "Released", listOf(issue("38", "Offline mode", "Tariq, Since May"))),
            ),
        )
    }
    CfBoard(columns, onMove = { columns = cfMoveBoardItems(columns, it) }, headingLevel = 3)
}

@Composable
fun BoardAreaExample() {
    fun cards(vararg names: String) = names.map { CfBoardItem(it, it, onClick = {}) }
    var columns by remember {
        mutableStateOf(
            listOf(
                CfBoardColumn("ideas", "Ideas", cards("A map of all trips", "Dark theme", "Faster search", "Offline mode"), CfHue.Yellow),
                CfBoardColumn("active", "In progress", cards("Import of photos", "New icons"), CfHue.Blue),
                CfBoardColumn("done", "Done", cards("Sign-in with a passkey"), CfHue.Green),
            ),
        )
    }
    CfBoardArea(
        columns,
        onMove = { columns = cfMoveBoardItems(columns, it) },
        Modifier.fillMaxWidth().height(480.dp),
        onMoveColumn = { columns = cfMoveBoardColumns(columns, it) },
    ) { Columns(emptyLabel = "No tasks") }
}

@Composable
fun BoardStaticExample() {
    CfBoard(
        listOf(
            CfBoardColumn("monday", "Monday", listOf(CfBoardItem("soup", "Soup"))),
            CfBoardColumn("tuesday", "Tuesday", listOf(CfBoardItem("pasta", "Pasta"))),
        ),
    )
}

@Composable
fun BoardLabelsExample() {
    var columns by remember {
        mutableStateOf(
            listOf(
                CfBoardColumn("offen", "Offen", listOf(CfBoardItem("brot", "Brot kaufen"))),
                CfBoardColumn("fertig", "Fertig", emptyList()),
            ),
        )
    }
    CfBoard(
        columns,
        onMove = { columns = cfMoveBoardItems(columns, it) },
        emptyLabel = "Keine Aufgaben",
        labels = cfBoardLabels(
            move = { "$it verschieben" },
            up = "Nach oben",
            down = "Nach unten",
            to = { "Nach $it" },
            moved = { item, column, position, count -> "$item: $column, $position von $count" },
        ),
    )
}

val BoardPage = Page(
    "Board",
    listOf(
        Example("Basic") { BoardExample() },
        Example("Cards that open a page") { BoardLinksExample() },
        Example("Over the whole screen") { BoardAreaExample() },
        Example("Without moving") { BoardStaticExample() },
        Example("Translated") { BoardLabelsExample() },
    ),
)
