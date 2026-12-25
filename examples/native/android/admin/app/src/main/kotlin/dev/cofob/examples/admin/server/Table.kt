package dev.cofob.examples.admin.server

import dev.cofob.examples.admin.data.Item

/** Error of a request. [fields] has the messages for the fields of a form. */
class ApiError(override val message: String, val fields: Map<String, String> = emptyMap()) : Exception(message)

/** Objects by their IDs. */
class Table<T : Item>(items: List<T>) {
    private val rows = items.associateByTo(linkedMapOf()) { it.id }

    val all: List<T> get() = rows.values.toList()

    operator fun contains(id: String): Boolean = id in rows

    operator fun get(id: String): T = rows[id] ?: throw ApiError("$id does not exist.")

    fun put(items: List<T>) = items.forEach { rows[it.id] = it }

    fun update(id: String, change: (T) -> T): T = change(get(id)).also { rows[id] = it }

    fun remove(ids: Collection<String>) = rows.keys.removeAll(ids.toSet())
}
