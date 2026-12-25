package dev.cofob.examples.messenger

import dev.cofob.examples.messenger.data.CHANNEL
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.findSticker
import dev.cofob.examples.messenger.data.firstName
import dev.cofob.examples.messenger.data.people
import dev.cofob.examples.messenger.data.personName
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.time.Duration.Companion.minutes

/** The time of the app. Tests set a fixed one. */
var clock: Clock = Clock.systemDefaultZone()

/** The language of the app. */
val locale: Locale = Locale.UK
private val hours = DateTimeFormatter.ofPattern("HH:mm", locale)
private val weekday = DateTimeFormatter.ofPattern("EEE", locale)
private val shortDate = DateTimeFormatter.ofPattern("d MMM", locale)

/** Time today, the day of this week, or the date. */
fun formatTime(time: Long, now: Long = clock.millis(), zone: ZoneId = clock.zone): String {
    val date = Instant.ofEpochMilli(time).atZone(zone)
    val days = ChronoUnit.DAYS.between(date.toLocalDate(), Instant.ofEpochMilli(now).atZone(zone).toLocalDate())
    return date.format(if (days <= 0) hours else if (days < 7) weekday else shortDate)
}

fun dateLabels(now: Long = clock.millis(), zone: ZoneId = clock.zone): Map<LocalDate, String> {
    val today = Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
    return mapOf(today to "Today", today.minusDays(1) to "Yesterday")
}

private fun formatSeconds(seconds: Int) = "%d:%02d".format(locale, seconds / 60, seconds % 60)

private fun plural(count: Int, one: String) = "%,d %s".format(locale, count, if (count == 1) one else "${one}s")

fun countMessages(count: Int): String = plural(count, "message")

private val codeFence = Regex("```\\w*\\n?")
private val mark = Regex("(\\*\\*|__|~~|`|\\*)(\\S(?:.*?\\S)?)\\1")
private val link = Regex("\\[([^]]+)]\\([^)]+\\)")
private val listMark = Regex("^\\s*(?:[-*+]|\\d+\\.)\\s+(?:\\[[ x]]\\s+)?")

/** Text in one line, without the marks of Markdown. A comma separates the items of a list. */
fun toPlainText(text: String): String {
    val lines = text.replace(codeFence, "").replace(mark, "$2").replace(link, "$1").lines().filter { it.isNotBlank() }
    return buildString {
        lines.forEachIndexed { index, line ->
            val inList = index > 0 && listMark.containsMatchIn(line) && listMark.containsMatchIn(lines[index - 1])
            if (index > 0) append(if (inList) ", " else " ")
            append(line.replace(listMark, "").trim())
        }
    }
}

/** One line for the list of chats, for quotes, and for notifications. */
fun summarize(message: Message): String = with(message.content) {
    val plain = toPlainText(text)
    when {
        sticker != null -> "${findSticker(sticker)?.emoji.orEmpty()} Sticker".trim()
        poll != null -> "Poll: ${poll.question}"
        voice != null -> "Voice message, ${formatSeconds(voice.seconds)}"
        contact != null -> plain.ifEmpty { "Contact: ${personName(contact)}" }
        plain.isNotEmpty() -> plain
        photos.isNotEmpty() -> if (photos.size > 1) "${photos.size} photos" else "Photo"
        video != null -> "Video"
        files.isNotEmpty() -> files.joinToString { it.name }
        place != null -> "Place: ${place.name}"
        else -> "Message"
    }
}

/** With the name of the author, where it is not clear. */
fun summarizeInChat(chat: Chat, message: Message): String {
    val named = message.author == ME && chat.kind != ChatKind.Saved || chat.kind == ChatKind.Group
    return if (named && !message.event) "${firstName(message.author)}: ${summarize(message)}" else summarize(message)
}

fun authorName(chat: Chat, message: Message): String = if (message.author == CHANNEL) chat.title else personName(message.author)

/** Second line below the name of a chat. */
fun describeChat(chat: Chat, typing: List<String> = emptyList(), now: Long = clock.millis()): String {
    if (typing.isNotEmpty()) return if (chat.kind == ChatKind.Person) "typing…" else "${typing.joinToString()} typing…"
    return when (chat.kind) {
        ChatKind.Group -> plural(chat.members.size + 1, "member")

        ChatKind.Channel -> plural(chat.subscribers, "subscriber")

        ChatKind.Saved -> "Only you see these messages"

        ChatKind.Person -> {
            val person = people[chat.members.firstOrNull()?.id] ?: return ""
            if (person.online) "online" else "last seen ${formatTime(now - person.lastSeen.minutes.inWholeMilliseconds, now)}"
        }
    }
}

/** Fewer [levels], each one the loudest of its part. */
fun shorten(levels: List<Float>, count: Int = 48): List<Float> {
    if (levels.size <= count) return levels
    return List(count) { index -> levels.subList(index * levels.size / count, (index + 1) * levels.size / count).max() }
}
