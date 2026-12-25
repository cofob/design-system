package dev.cofob.examples.messenger.store

import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.Person
import dev.cofob.examples.messenger.data.contacts
import dev.cofob.examples.messenger.data.firstName
import dev.cofob.examples.messenger.data.people

/** @property first ID of the first new message. */
class Unread(val count: Int, val mention: Boolean, val first: String?)

private val mention = Regex("(^|\\s)@${people.getValue(ME).username}\\b")

fun MessengerState.unread(chat: Chat): Unread {
    val new = messages(chat.id).takeLastWhile { it.time > chat.readTime }.filter { it.author != ME && !it.event }
    return Unread(new.size, new.any { mention.containsMatchIn(it.content.text) }, new.firstOrNull()?.id)
}

fun MessengerState.isUnread(chat: Chat): Boolean = chat.markedUnread || unread(chat).count > 0

/** Pinned chats first, then the chats with the last messages. */
fun MessengerState.sortedChats(): List<Chat> =
    chats.values.sortedWith(compareByDescending<Chat> { it.pinned }.thenByDescending { messages(it.id).lastOrNull()?.time ?: 0L })

fun MessengerState.isEmpty(chat: Chat): Boolean = messages(chat.id).isEmpty() && chat.draft.isEmpty()

fun MessengerState.typingNames(chat: String): List<String> = typing[chat].orEmpty().map(::firstName)

class SearchResult(val chats: List<Chat>, val people: List<Person>, val messages: List<Pair<Chat, Message>>)

fun MessengerState.search(query: String): SearchResult {
    fun matches(text: String) = text.contains(query, ignoreCase = true)
    val foundChats = chats.values.filter { matches(it.title) }
    val shown = foundChats.map { it.id }
    val foundPeople = contacts.filter { it.id !in shown && (matches(it.name) || matches("@${it.username}")) }
    val foundMessages = chats.values.flatMap { chat ->
        messages(chat.id).filter { !it.event && matches(it.content.text) }.map { chat to it }
    }
    return SearchResult(foundChats, foundPeople, foundMessages.sortedByDescending { it.second.time })
}
