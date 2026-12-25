package dev.cofob.design

import androidx.compose.foundation.layout.add
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.getOrNull

/**
 * A card of [CfBoard].
 *
 * @param label name of the card. It is the content too, if there is no [content].
 * @param onClick opens the card. Its [label] is above the [content] then.
 */
@Immutable
public class CfBoardItem(
    public val id: String,
    public val label: String,
    public val onClick: (() -> Unit)? = null,
    public val content: (@Composable () -> Unit)? = null,
)

@Immutable
public class CfBoardColumn(public val id: String, public val label: String, public val items: List<CfBoardItem>)

/** A card that goes to a place in a column: before the card [before], or to the end. */
@Immutable
public data class CfBoardMove(val id: String, val column: String, val before: String?)

/** The texts of the buttons and messages of [CfBoard]. */
@Immutable
public class CfBoardLabels(
    public val move: (item: String) -> String,
    public val up: String,
    public val down: String,
    public val to: (column: String) -> String,
    public val moved: (item: String, column: String, position: Int, count: Int) -> String,
)

@Composable
public fun cfBoardLabels(
    move: (item: String) -> String = messageLabel(R.string.cf_board_move),
    up: String = stringResource(R.string.cf_board_up),
    down: String = stringResource(R.string.cf_board_down),
    to: (column: String) -> String = messageLabel(R.string.cf_board_to),
    moved: (item: String, column: String, position: Int, count: Int) -> String = movedLabel(),
): CfBoardLabels = CfBoardLabels(move, up, down, to, moved)

@Composable
private fun movedLabel(): (String, String, Int, Int) -> String {
    val resources = LocalResources.current
    return { item, column, position, count -> resources.getString(R.string.cf_board_moved, item, column, position, count) }
}

/** Returns the columns after a move. Use it in `onMove` of [CfBoard]. */
public fun moveBoardItems(columns: List<CfBoardColumn>, move: CfBoardMove): List<CfBoardColumn> {
    val moved = columns.flatMap { it.items }.find { it.id == move.id }
    if (moved == null || move.before == move.id || columns.none { it.id == move.column }) return columns
    return columns.map { column ->
        val items = column.items.filterNot { it.id == move.id }.toMutableList()
        if (column.id == move.column) {
            val index = items.indexOfFirst { it.id == move.before }
            items.add(if (index < 0) items.size else index, moved)
        }
        CfBoardColumn(column.id, column.label, items)
    }
}

internal enum class BoardDirection { Up, Down, Previous, Next }

/** The move of a card by one place, or to the start of the next column. */
internal fun findBoardMove(columns: List<CfBoardColumn>, id: String, direction: BoardDirection): CfBoardMove? {
    val place = columns.indexOfFirst { column -> column.items.any { it.id == id } }
    val column = columns.getOrNull(place) ?: return null
    val index = column.items.indexOfFirst { it.id == id }
    return when (direction) {
        BoardDirection.Up -> column.items.getOrNull(index - 1)?.let { CfBoardMove(id, column.id, it.id) }
        BoardDirection.Down ->
            if (index == column.items.lastIndex) null else CfBoardMove(id, column.id, column.items.getOrNull(index + 2)?.id)
        else -> columns.getOrNull(if (direction == BoardDirection.Next) place + 1 else place - 1)?.let { moveToColumn(id, it) }
    }
}

internal fun moveToColumn(id: String, column: CfBoardColumn): CfBoardMove =
    CfBoardMove(id, column.id, column.items.firstOrNull()?.id)
