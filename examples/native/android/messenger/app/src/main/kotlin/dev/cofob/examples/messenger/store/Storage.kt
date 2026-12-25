package dev.cofob.examples.messenger.store

import android.util.AtomicFile
import dev.cofob.examples.messenger.clock
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.Folder
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessageStatus
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.Settings
import dev.cofob.examples.messenger.data.createSeed
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import java.io.File
import java.io.IOException
import java.time.ZoneId

/**
 * Only the differences from the first data, and not the 4000 messages of the long conversation.
 *
 * @property changed new and changed messages of each chat.
 * @property removed IDs of the deleted messages of the first data.
 */
@Serializable
private class Saved(
    val seededAt: Long,
    val chats: Map<String, Chat>,
    val changed: Map<String, List<Message>>,
    val removed: Map<String, List<String>>,
    val folders: List<Folder>,
    val settings: Settings,
    val events: Int,
    val lastChat: String,
)

/** Keeps the state in a JSON file. Its functions read and write files, so call them outside of the main thread. */
class Storage(file: File, private val zone: ZoneId = clock.zone) {
    private val file = AtomicFile(file)
    private val json = Json { ignoreUnknownKeys = true }
    private lateinit var seed: MessengerState

    val size: Long get() = file.baseFile.length()

    fun load(now: Long): MessengerState {
        val saved = try {
            json.decodeFromString<Saved>(file.readFully().decodeToString())
        } catch (_: IOException) {
            null
        } catch (_: SerializationException) {
            // A file of another version.
            null
        }
        seed = createSeed(saved?.seededAt ?: now, zone)
        if (saved == null) return seed
        val messages = seed.messages.toMutableMap()
        for (id in saved.changed.keys + saved.removed.keys) {
            messages[id] = merge(messages[id].orEmpty(), saved.changed[id].orEmpty(), saved.removed[id].orEmpty())
        }
        return seed.copy(
            chats = saved.chats,
            messages = messages,
            folders = saved.folders,
            settings = saved.settings,
            events = saved.events,
            lastChat = saved.lastChat,
        )
    }

    private fun merge(original: List<Message>, changed: List<Message>, removed: List<String>): List<Message> {
        // The app closed before these messages were sent.
        val new = changed.map { if (it.status == MessageStatus.Sending) it.copy(status = MessageStatus.Failed) else it }
        val replaced = new.map { it.id } + removed
        return (original.filter { it.id !in replaced } + new).sortedBy { it.time }
    }

    @Synchronized
    fun save(state: MessengerState) {
        val changed = mutableMapOf<String, List<Message>>()
        val removed = mutableMapOf<String, List<String>>()
        for ((id, list) in state.messages) {
            val original = seed.messages(id)
            if (list === original) continue
            val known = original.associateBy { it.id }
            val ids = list.mapTo(HashSet()) { it.id }
            changed[id] = list.filter { known[it.id] !== it }
            removed[id] = known.keys.filter { it !in ids }
        }
        val saved = with(state) { Saved(seededAt, chats, changed, removed, folders, settings, events, lastChat) }
        val stream = file.startWrite()
        try {
            stream.write(json.encodeToString(saved).encodeToByteArray())
            file.finishWrite(stream)
        } catch (error: IOException) {
            file.failWrite(stream)
            throw error
        }
    }

    fun clear() = file.delete()
}
