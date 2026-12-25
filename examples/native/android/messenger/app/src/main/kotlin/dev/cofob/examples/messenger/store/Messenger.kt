package dev.cofob.examples.messenger.store

import dev.cofob.examples.messenger.authorName
import dev.cofob.examples.messenger.clock
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.Content
import dev.cofob.examples.messenger.data.Folder
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Member
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessageStatus
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.Settings
import dev.cofob.examples.messenger.data.firstName
import dev.cofob.examples.messenger.data.personName
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID
import kotlin.time.Duration.Companion.milliseconds

fun createId(): String = UUID.randomUUID().toString().take(8)

/**
 * The state of the app and all its changes. It lives as long as the process, because the other people also write while
 * no screen is open.
 *
 * @param connected without a connection, a message fails.
 * @param notify gets a message of another person, if the user wants notifications.
 */
class Messenger(
    initial: MessengerState,
    private val storage: Storage,
    val files: FileStore,
    private val scope: CoroutineScope,
    private val connected: () -> Boolean,
    private val notify: (Chat, Message) -> Unit,
) {
    private val mutableState = MutableStateFlow(initial)
    val state: StateFlow<MessengerState> = mutableState.asStateFlow()
    private val simulation = Simulation(this, scope)

    init {
        scope.launch {
            state.drop(1).collectLatest {
                delay(300.milliseconds)
                save()
            }
        }
        simulation.startEvents()
    }

    suspend fun save() = withContext(NonCancellable + Dispatchers.IO) { storage.save(state.value) }

    /** Bytes of the messages and of the files. */
    suspend fun measure(): Pair<Long, Long> {
        save()
        return withContext(Dispatchers.IO) { storage.size to files.size() }
    }

    /** Starts again with the first data. */
    suspend fun reset() {
        simulation.stop()
        val seed = withContext(Dispatchers.IO) {
            files.clear()
            storage.clear()
            storage.load(clock.millis())
        }
        mutableState.value = seed.copy(settings = state.value.settings)
        simulation.startEvents()
    }

    internal fun update(change: (MessengerState) -> MessengerState) = mutableState.update(change)

    fun chat(id: String): Chat? = state.value.chats[id]

    fun message(chat: String, id: String): Message? = state.value.messages(chat).find { it.id == id }

    fun updateChat(id: String, change: (Chat) -> Chat) = update { state ->
        val chat = state.chats[id] ?: return@update state
        state.copy(chats = state.chats + (id to change(chat)))
    }

    private fun updateMessages(chat: String, change: (List<Message>) -> List<Message>) = update { state ->
        state.copy(messages = state.messages + (chat to change(state.messages(chat))))
    }

    fun updateMessage(chat: String, id: String, change: (Message) -> Message) =
        updateMessages(chat) { list -> list.map { if (it.id == id) change(it) else it } }

    private fun addMessage(
        chat: String,
        author: String,
        content: Content,
        replyTo: String? = null,
        forwardedFrom: String? = null,
        event: Boolean = false,
        status: MessageStatus? = null,
    ): Message {
        val message = Message(createId(), author, clock.millis(), content, replyTo, forwardedFrom, event, status = status)
        updateMessages(chat) { list ->
            // Two messages of the same moment keep their order.
            list + message.copy(time = maxOf(message.time, (list.lastOrNull()?.time ?: 0) + 1))
        }
        return message
    }

    /** A message of another person. */
    fun receive(chatId: String, author: String, content: Content, replyTo: String? = null) {
        val chat = chat(chatId) ?: return
        val message = addMessage(chatId, author, content, replyTo)
        if (!chat.muted && state.value.settings.notify) notify(chat, message)
    }

    fun send(chatId: String, content: Content, forwardedFrom: String? = null) {
        val chat = chat(chatId) ?: return
        val message = addMessage(chatId, ME, content, chat.replyTo, forwardedFrom, status = MessageStatus.Sending)
        updateChat(chatId) { it.copy(draft = "", replyTo = null, archived = false) }
        markRead(chatId)
        deliver(chatId, message.id)
    }

    private fun deliver(chat: String, id: String) {
        scope.launch {
            delay(600.milliseconds)
            val sent = connected()
            updateMessage(chat, id) { it.copy(status = if (sent) MessageStatus.Sent else MessageStatus.Failed) }
            if (sent) simulation.respond(chat, id)
        }
    }

    fun retry(chat: String, id: String) {
        updateMessage(chat, id) { it.copy(status = MessageStatus.Sending) }
        deliver(chat, id)
    }

    fun edit(chat: String, id: String, text: String) = updateMessage(chat, id) {
        if (it.content.text == text) it else it.copy(content = it.content.copy(text = text), edited = true)
    }

    /** Returns a function that puts the messages back. */
    fun deleteMessages(chat: String, ids: Set<String>): () -> Unit {
        val deleted = state.value.messages(chat).filter { it.id in ids }
        updateMessages(chat) { list -> list.filter { it.id !in ids } }
        return { updateMessages(chat) { list -> (list + deleted).sortedBy { it.time } } }
    }

    fun forward(from: String, ids: Set<String>, to: String) {
        val chat = chat(from) ?: return
        for (message in state.value.messages(from).filter { it.id in ids }) {
            val content = message.content.copy(poll = message.content.poll?.copy(vote = emptySet()))
            send(to, content, message.forwardedFrom ?: authorName(chat, message))
        }
    }

    fun toggleReaction(chat: String, id: String, emoji: String, person: String = ME) = updateMessage(chat, id) {
        val names = it.reactions[emoji].orEmpty()
        val next = if (person in names) names - person else names + person
        // A known emoji keeps its place in the row.
        it.copy(reactions = if (next.isEmpty()) it.reactions - emoji else it.reactions + (emoji to next))
    }

    fun togglePin(chat: String, id: String) = updateChat(chat) {
        it.copy(pinnedMessages = if (id in it.pinnedMessages) it.pinnedMessages - id else it.pinnedMessages + id)
    }

    fun vote(chat: String, id: String, vote: Set<String>) = updateMessage(chat, id) {
        it.copy(content = it.content.copy(poll = it.content.poll?.copy(vote = vote)))
    }

    fun markRead(chat: String) {
        val last = state.value.messages(chat).lastOrNull()?.time ?: 0
        updateChat(chat) {
            if (it.readTime >= last && !it.markedUnread) it else it.copy(readTime = maxOf(last, it.readTime), markedUnread = false)
        }
    }

    /** The ID of the chat with a person. The chat is new if the user deleted it. */
    fun chatWith(person: String): String {
        if (person == ME) return "saved"
        if (chat(person) == null) addChat(person, ChatKind.Person, personName(person), listOf(person))
        return person
    }

    private fun addChat(id: String, kind: ChatKind, title: String, members: List<String>) {
        val chat = Chat(id, kind, title, members = members.map { Member(it) }, readTime = clock.millis())
        update { it.copy(chats = it.chats + (id to chat)) }
    }

    /** Returns the ID of the group. */
    fun createGroup(title: String, members: Collection<String>): String {
        val id = "group-${createId()}"
        addChat(id, ChatKind.Group, title, members.toList())
        addEvent(id, "You created the group")
        return id
    }

    private fun addEvent(chat: String, text: String) {
        addMessage(chat, ME, Content(text), event = true)
    }

    fun removeMember(chat: String, id: String) {
        updateChat(chat) { it.copy(members = it.members.filter { member -> member.id != id }) }
        addEvent(chat, "You removed ${firstName(id)}")
    }

    fun addMembers(chat: String, ids: Collection<String>) {
        if (ids.isEmpty()) return
        updateChat(chat) { it.copy(members = it.members + ids.map { id -> Member(id) }) }
        addEvent(chat, "You added ${ids.joinToString(transform = ::firstName)}")
    }

    /** Returns a function that puts the chat back. */
    fun deleteChat(id: String): () -> Unit {
        val before = state.value
        val chat = before.chats[id] ?: return {}
        update { it.copy(chats = it.chats - id, messages = it.messages + (id to emptyList())) }
        return { update { it.copy(chats = it.chats + (id to chat), messages = it.messages + (id to before.messages(id))) } }
    }

    fun toggleFolder(folder: String, chat: String) = update { state ->
        state.copy(
            folders = state.folders.map {
                if (it.id != folder) it else it.copy(chats = if (chat in it.chats) it.chats - chat else it.chats + chat)
            },
        )
    }

    fun addFolder(name: String) = update { it.copy(folders = it.folders + Folder("folder-${createId()}", name)) }

    fun removeFolder(id: String) = update { it.copy(folders = it.folders.filter { folder -> folder.id != id }) }

    fun updateSettings(change: (Settings) -> Settings) = update { it.copy(settings = change(it.settings)) }

    fun rememberChat(id: String) = update { if (it.lastChat == id) it else it.copy(lastChat = id) }
}
