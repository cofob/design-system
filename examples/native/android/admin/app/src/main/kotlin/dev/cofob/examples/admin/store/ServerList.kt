package dev.cofob.examples.admin.store

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.cofob.design.CfToastAction
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.data.Item
import dev.cofob.examples.admin.server.ApiError
import dev.cofob.examples.admin.server.Server
import kotlinx.coroutines.launch
import kotlin.time.Duration.Companion.seconds

/** Data from the server. After a failed reload, [data] keeps the old value. */
class Resource<out T>(val data: T? = null, val loading: Boolean = false, val error: String? = null)

/** A list from the server. Changes show at once and go back after a failure. */
class ServerList<T : Item>(private val store: Store, private val request: Server.() -> List<T>) {
    var resource by mutableStateOf(Resource<List<T>>())
        private set

    /** Number of local changes. A reload that started before a change has old data. */
    private var changes = 0

    val items: List<T> get() = resource.data.orEmpty()

    fun load() {
        store.scope.launch { reload() }
    }

    private suspend fun reload() {
        resource = Resource(resource.data, loading = true)
        while (true) {
            val before = changes
            try {
                val data = store.request(request)
                if (changes != before) continue
                resource = Resource(data)
            } catch (error: ApiError) {
                resource = Resource(resource.data, error = error.message)
            }
            return
        }
    }

    private fun set(items: List<T>) {
        changes += 1
        resource = Resource(items, resource.loading, resource.error)
    }

    /** Adds items, or replaces the items with the same ID. */
    fun put(items: List<T>) {
        val new = items.associateBy { it.id }
        val old = this.items.map { new[it.id] ?: it }
        val known = this.items.mapTo(HashSet()) { it.id }
        set(old + items.filter { it.id !in known })
    }

    fun put(item: T) = put(listOf(item))

    fun remove(ids: Set<String>) = set(items.filter { it.id !in ids })

    /**
     * Shows a change at once and sends it. If the request fails, only the changed items go back to their old values.
     *
     * @param failure title of the message after a failure.
     * @param update returns the new item, or null to remove it.
     * @return false after a failure.
     */
    suspend fun change(ids: Set<String>, failure: String, update: (T) -> T?, request: Server.() -> Unit): Boolean {
        val before = items.filter { it.id in ids }
        set(items.mapNotNull { if (it.id in ids) update(it) else it })
        try {
            store.request(request)
            changes += 1
            return true
        } catch (error: ApiError) {
            put(before)
            store.show(failure, error.message, CfTone.Danger)
            return false
        }
    }

    /** Removes items and shows a message with an undo button for ten seconds. */
    suspend fun removeWithUndo(
        ids: Set<String>,
        title: String,
        failure: String,
        description: String? = null,
        remove: Server.() -> Unit,
        restore: Server.(List<T>) -> Unit,
    ) {
        val removed = items.filter { it.id in ids }
        if (!change(ids, failure, { null }, remove)) return
        val undo = CfToastAction("Undo") {
            put(removed)
            store.scope.launch {
                try {
                    store.request { restore(removed) }
                    changes += 1
                } catch (error: ApiError) {
                    remove(ids)
                    store.show("Undo failed", error.message, CfTone.Danger)
                }
            }
        }
        store.show(title, description, action = undo, duration = 10.seconds)
    }
}
