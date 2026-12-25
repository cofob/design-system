package dev.cofob.design

import androidx.compose.foundation.layout.add
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.semantics.getOrNull

/** A button at the end of a row of [CfTree]. */
@Immutable
public class CfTreeAction(public val label: String, public val icon: @Composable () -> Unit, public val onClick: () -> Unit)

/**
 * An item of [CfTree]. With a list of [children], even an empty one, it can be open or closed.
 *
 * @param muted shows the label in a lighter color, for example for a hidden object.
 */
@Immutable
public class CfTreeItem(
    public val id: String,
    public val label: String,
    public val children: List<CfTreeItem>? = null,
    public val icon: (@Composable () -> Unit)? = null,
    public val enabled: Boolean = true,
    public val muted: Boolean = false,
    public val actions: List<CfTreeAction> = emptyList(),
) {
    public fun copy(label: String = this.label, children: List<CfTreeItem>? = this.children): CfTreeItem =
        CfTreeItem(id, label, children, icon, enabled, muted, actions)
}

public enum class CfTreePlace { Before, Inside, After }

public enum class CfTreeDirection { Up, Down, In, Out }

/** Moves the items [ids] before, after, or into the item [target]. */
public data class CfTreeMove(val ids: List<String>, val target: String, val place: CfTreePlace)

/** The items after [move]. */
public fun moveTreeItems(items: List<CfTreeItem>, move: CfTreeMove): List<CfTreeItem> {
    val moved = mutableListOf<CfTreeItem>()
    var placed = false
    fun take(siblings: List<CfTreeItem>): List<CfTreeItem> = siblings.mapNotNull { item ->
        if (item.id in move.ids) {
            moved += item
            null
        } else {
            item.children?.let { item.copy(children = take(it)) } ?: item
        }
    }
    fun put(siblings: List<CfTreeItem>): List<CfTreeItem> = siblings.flatMap { item ->
        if (item.id != move.target) {
            return@flatMap listOf(item.children?.let { item.copy(children = put(it)) } ?: item)
        }
        placed = true
        when (move.place) {
            CfTreePlace.Before -> moved + item
            CfTreePlace.Inside -> listOf(item.copy(children = item.children.orEmpty() + moved))
            CfTreePlace.After -> listOf(item) + moved
        }
    }
    val next = put(take(items))
    return if (placed) next else items
}

/** The move of the items [ids] in one [direction], or null at the end of the list. Use it for menus. */
public fun findTreeMove(items: List<CfTreeItem>, ids: Collection<String>, direction: CfTreeDirection): CfTreeMove? {
    val path = findPath(items, ids.lastOrNull() ?: return null)
    val item = path.lastOrNull() ?: return null
    val parent = path.getOrNull(path.size - 2)
    val siblings = parent?.children ?: items
    val index = siblings.indexOf(item)
    val previous = siblings.take(index).lastOrNull { it.id !in ids }?.id
    val (target, place) = when (direction) {
        CfTreeDirection.Up -> previous to CfTreePlace.Before
        CfTreeDirection.Down -> siblings.drop(index + 1).firstOrNull { it.id !in ids }?.id to CfTreePlace.After
        CfTreeDirection.In -> previous to CfTreePlace.Inside
        CfTreeDirection.Out -> parent?.id to CfTreePlace.After
    }
    return target?.let { CfTreeMove(topIds(items, ids), it, place) }
}

/** The item with the ID and its parents, from the top. */
internal fun findPath(items: List<CfTreeItem>, id: String): List<CfTreeItem> {
    for (item in items) {
        if (item.id == id) return listOf(item)
        val path = findPath(item.children.orEmpty(), id)
        if (path.isNotEmpty()) return listOf(item) + path
    }
    return emptyList()
}

/** The IDs in the order of the tree, without the items inside other ones. */
internal fun topIds(items: List<CfTreeItem>, ids: Collection<String>): List<String> =
    items.flatMap { if (it.id in ids) listOf(it.id) else topIds(it.children.orEmpty(), ids) }

internal fun isMoveInTree(items: List<CfTreeItem>, move: CfTreeMove): Boolean {
    val path = findPath(items, move.target)
    if (move.ids.isEmpty() || path.isEmpty() || path.any { it.id in move.ids }) return false
    return move.place != CfTreePlace.Inside || path.last().enabled
}

internal class TreeRow(val item: CfTreeItem, val level: Int, val parent: String?, val expanded: Boolean?)

/** The visible rows. */
internal fun treeRows(items: List<CfTreeItem>, expanded: Set<String>): List<TreeRow> = buildList {
    fun addRows(siblings: List<CfTreeItem>, level: Int, parent: String?) {
        for (item in siblings) {
            val open = item.children?.let { item.id in expanded }
            add(TreeRow(item, level, parent, open))
            if (open == true) addRows(item.children, level + 1, item.id)
        }
    }
    addRows(items, 0, null)
}
