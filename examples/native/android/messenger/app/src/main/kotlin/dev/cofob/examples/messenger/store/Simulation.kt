package dev.cofob.examples.messenger.store

import dev.cofob.examples.messenger.data.CHANNEL
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.Content
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.MessageStatus
import dev.cofob.examples.messenger.data.Photos
import dev.cofob.examples.messenger.data.people
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Duration.Companion.seconds

private fun findAnswer(content: Content, count: Int): String {
    val answers = with(content) {
        when {
            photos.isNotEmpty() -> listOf("Nice light. Where is that?", "I like the first one.")

            files.isNotEmpty() -> listOf("Thanks. I will read it this evening.")

            voice != null -> listOf("I am in a meeting. I will listen to it later.")

            place != null -> listOf("I know this place. See you there.")

            poll != null -> listOf("I voted.")

            sticker != null -> listOf("😄")

            "?" in text -> listOf(
                "Yes, that works for me.",
                "I am not sure. I will look and write to you.",
                "Tomorrow after ten is better.",
            )

            else -> listOf("Good.", "Thanks, I have it.", "Fine for me.", "I will do that today.", "Let us do it like that.")
        }
    }
    return answers[count % answers.size]
}

private class Event(val delay: Duration, val run: Simulation.() -> Unit)

/** Messages that come without a message of the user. The list ends, so the app becomes quiet. */
private val events = listOf(
    Event(8.seconds) { type("mei", "mei", Content("And the adapter, if you have it.")) },
    Event(14.seconds) { type("ridge", "tomas", Content("I bring coffee for all.")) },
    Event(16.seconds) { messenger.toggleReaction("ridge", "r19", "👍", "ada") },
    Event(22.seconds) { type("frontend", "sam", Content("The release is out. The notes are in the channel.")) },
    Event(12.seconds) { messenger.receive("releases", CHANNEL, Content("**5.3**\n\n- The date field accepts a range")) },
    Event(25.seconds) { type("ada", "ada", Content("And now it is sunny.", photos = listOf(Photos.coast))) },
    Event(30.seconds) { type("ridge", "mei", Content("Then I am at the station at 7:30.")) },
    Event(20.seconds) { messenger.receive("trails", CHANNEL, Content("**High pass:** open again. Ice in the morning.")) },
)

/** The other people. They read, type, answer, and react. The same steps always have the same result. */
internal class Simulation(val messenger: Messenger, private val scope: CoroutineScope) {
    private val jobs = mutableMapOf<String, Job>()

    /** One task for each key. A new one replaces it. */
    private fun schedule(key: String, delay: Duration, task: () -> Unit) {
        jobs[key]?.cancel()
        jobs[key] = scope.launch {
            delay(delay)
            if (messenger.state.value.settings.activity) task()
        }
    }

    fun type(chat: String, author: String, content: Content, replyTo: String? = null) {
        setTyping(chat, author, true)
        jobs["type $chat $author"] = scope.launch {
            delay(1200.milliseconds + 25.milliseconds * content.text.length)
            setTyping(chat, author, false)
            messenger.receive(chat, author, content, replyTo)
        }
    }

    private fun setTyping(chat: String, person: String, active: Boolean) = messenger.update {
        val others = it.typing[chat].orEmpty() - person
        it.copy(typing = it.typing + (chat to if (active) others + person else others))
    }

    /** Runs after a message of the user was sent. */
    fun respond(chatId: String, id: String) {
        val chat = messenger.chat(chatId) ?: return
        val message = messenger.message(chatId, id) ?: return
        val online = chat.members.mapNotNull { people[it.id] }.filter { it.online }
        if (online.isEmpty()) return
        val count = messenger.state.value.messages(chatId).count { it.author == ME }
        val person = online.find { "@${it.username}" in message.content.text } ?: online[count % online.size]
        schedule("read $chatId", 900.milliseconds) {
            messenger.state.value.messages(chatId).takeLast(20)
                .filter { it.author == ME && it.status == MessageStatus.Sent }
                .forEach { sent -> messenger.updateMessage(chatId, sent.id) { it.copy(status = MessageStatus.Read) } }
        }
        if (message.content.poll != null) schedule("vote $id", 1600.milliseconds) { vote(chatId, id, count) }
        if (count % 3 == 0) schedule("react $id", 1800.milliseconds) { messenger.toggleReaction(chatId, id, "👍", person.id) }
        schedule("answer $chatId", 2200.milliseconds) {
            type(chatId, person.id, Content(findAnswer(message.content, count)), if (chat.kind == ChatKind.Group) id else null)
        }
    }

    private fun vote(chat: String, id: String, count: Int) = messenger.updateMessage(chat, id) { message ->
        val poll = message.content.poll ?: return@updateMessage message
        val options = poll.options.mapIndexed { index, option ->
            if (index == count % poll.options.size) option.copy(votes = option.votes + 1) else option
        }
        message.copy(content = message.content.copy(poll = poll.copy(options = options)))
    }

    fun startEvents() {
        jobs["events"]?.cancel()
        jobs["events"] = scope.launch {
            while (true) {
                val next = messenger.state.value.events
                val event = events.getOrNull(next) ?: break
                delay(event.delay)
                if (!messenger.state.value.settings.activity) continue
                event.run(this@Simulation)
                messenger.update { it.copy(events = next + 1) }
            }
        }
    }

    fun stop() {
        jobs.values.forEach { it.cancel() }
        jobs.clear()
    }
}
