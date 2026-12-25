package dev.cofob.examples.messenger.chats

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfListbox
import dev.cofob.design.CfListboxItem
import dev.cofob.design.CfSize
import dev.cofob.design.CofobTheme
import dev.cofob.design.cfHighlight
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.ChatAvatar
import dev.cofob.examples.messenger.PersonAvatar
import dev.cofob.examples.messenger.authorName
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.formatTime
import dev.cofob.examples.messenger.store.SearchResult
import dev.cofob.examples.messenger.store.search
import dev.cofob.examples.messenger.toPlainText
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val LIMIT = 40

/** Part of the text around the first result. */
private fun cut(text: String, query: String): String {
    val start = text.indexOf(query, ignoreCase = true) - 24
    return if (start > 0) "…${text.substring(text.indexOf(' ', start) + 1)}" else text
}

private class Results(val query: String, val found: SearchResult)

@Composable
fun SearchResults(app: App, state: MessengerState, query: String) {
    val results by produceState<Results?>(null, query, state.messages) {
        value = Results(query, withContext(Dispatchers.Default) { state.search(query) })
    }
    val (text, found) = results?.let { it.query to it.found } ?: return
    if (found.chats.isEmpty() && found.people.isEmpty() && found.messages.isEmpty()) {
        CfEmptyState("No results", Modifier.padding(CofobTheme.metrics.space3))
        return
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        val chats = found.chats.map { CfListboxItem(it.id, it.title, leading = { ChatAvatar(app.messenger.files, it, CfSize.Sm) }) }
        Group("Chats", chats) { app.navigator.open(it) }
        val people = found.people.map { CfListboxItem(it.id, it.name, "@${it.username}", leading = { PersonAvatar(it.id) }) }
        Group("People", people) { app.navigator.open(app.messenger.chatWith(it)) }
        val messages = found.messages.take(LIMIT).map { (chat, message) ->
            CfListboxItem(
                chat.id to message.id,
                if (chat.kind == ChatKind.Group) "${authorName(chat, message)} · ${chat.title}" else chat.title,
                cfHighlight(cut(toPlainText(message.content.text), text), text),
                meta = formatTime(message.time),
            )
        }
        val title = if (found.messages.size > LIMIT) "Messages, $LIMIT of ${found.messages.size}" else "Messages"
        Group(title, messages) { (chat, message) -> app.navigator.open(chat, message) }
    }
}

@Composable
private fun <T> Group(title: String, items: List<CfListboxItem<T>>, onOpen: (T) -> Unit) {
    if (items.isEmpty()) return
    val space = CofobTheme.metrics.space3
    CfHeading(title, Modifier.padding(start = space, top = space, end = space), size = CfHeadingSize.Sm)
    CfListbox(items, emptySet(), { it.firstOrNull()?.let(onOpen) }, title)
}
