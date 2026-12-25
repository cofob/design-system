package dev.cofob.examples.messenger.data

import kotlin.time.Duration.Companion.days
import kotlin.time.Duration.Companion.hours

private val parts = listOf("sidebar", "search", "date field", "table", "upload", "settings page", "login form", "menu")
private val states = listOf("on phones", "in the dark theme", "with a slow network", "after a reload", "in Firefox")
private val lines = listOf<(part: String, state: String) -> String>(
    { part, state -> "The $part has a wrong height $state." },
    { part, _ -> "I will look at the $part after lunch." },
    { part, state -> "The $part works $state now." },
    { part, _ -> "Can somebody review the change of the $part?" },
    { part, _ -> "Merged. The $part is in the next release." },
    { part, state -> "The test for the $part fails $state. The log has no error." },
    { part, _ -> "I removed 40 lines from the $part, and nothing changed." },
    { _, _ -> "Good." },
    { _, _ -> "Thanks." },
    { _, _ -> "I see the same here." },
    { _, _ -> "Done." },
    { _, _ -> "The build is green again." },
    { _, _ -> "Let us talk about it tomorrow." },
    { part, _ -> "Do we still need the old $part?" },
    { part, state ->
        "Two people wrote about the $part. It is slow $state, but only with many rows. " +
            "I measured it: 180 ms for the first view and 12 ms after that."
    },
    { _, _ -> "The fix is one line:\n\n```css\nmin-inline-size: 0;\n```" },
    { _, _ -> "Run `npm test` before you merge, please." },
    { _, _ -> "The plan:\n\n1. Fix the tests\n2. Merge\n3. Release on Thursday" },
)
private val authors = listOf("mei", "sam", "priya", ME, "sam", "mei")
private val reactions = listOf("👍", "🎉", "👀")

const val LONG_CHAT_LENGTH = 4000

/** Messages of about three months. The last one is some hours old. */
fun createLongChat(now: Long): List<Message> {
    val random = SeededRandom(7)
    val last = now - 3.hours.inWholeMilliseconds
    val start = now - 92.days.inWholeMilliseconds
    val step = (last - start).toDouble() / LONG_CHAT_LENGTH
    var time = start.toDouble()
    var author = ME
    val messages = List(LONG_CHAT_LENGTH) { index ->
        if (random.next() > 0.35) author = random.pick(authors)
        time += step * (if (random.next() > 0.94) 8.0 else 0.4) * (0.5 + random.next())
        val line = random.pick(lines)
        val text = line(random.pick(parts), random.pick(states))
        val answers = index > 10 && random.next() > 0.92
        Message(
            id = "long-$index",
            author = author,
            time = time.toLong(),
            content = Content(text),
            replyTo = if (answers) "long-${index - 1 - (random.next() * 8).toInt()}" else null,
            status = if (author == ME) MessageStatus.Read else null,
            reactions = if (random.next() > 0.9) mapOf(random.pick(reactions) to listOf(if (author == "sam") "mei" else "sam")) else emptyMap(),
        )
    }
    // The random steps end some days too early.
    val rest = last - messages.last().time
    return messages.map { it.copy(time = it.time + rest) }
}
