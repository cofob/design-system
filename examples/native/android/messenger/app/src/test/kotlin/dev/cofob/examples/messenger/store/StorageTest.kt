package dev.cofob.examples.messenger.store

import dev.cofob.examples.messenger.data.Content
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.MessageStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.Instant
import java.time.ZoneOffset

@RunWith(RobolectricTestRunner::class)
class StorageTest {
    @get:Rule
    val folder = TemporaryFolder()

    private val now = Instant.parse("2026-07-16T14:41:00Z").toEpochMilli()

    @Test
    fun keepsTheDifferences() {
        val file = folder.root.resolve("messenger.json")
        val storage = Storage(file, ZoneOffset.UTC)
        val seed = storage.load(now)
        val removed = seed.messages("ridge").first()
        val sent = Message("new", ME, now, Content("On my way"), status = MessageStatus.Sending)
        storage.save(seed.copy(messages = seed.messages + ("ridge" to seed.messages("ridge") - removed + sent)))

        val loaded = Storage(file, ZoneOffset.UTC).load(now + 1_000_000)
        assertEquals(seed.messages("ridge").drop(1), loaded.messages("ridge").dropLast(1))
        // The app closed before it was sent.
        assertEquals(sent.copy(status = MessageStatus.Failed), loaded.messages("ridge").last())
        assertEquals(seed.messages("ada"), loaded.messages("ada"))
    }

    @Test
    fun startsAgainAfterABrokenFile() {
        val file = folder.root.resolve("messenger.json").apply { writeText("{") }
        assertTrue(Storage(file, ZoneOffset.UTC).load(now).chats.isNotEmpty())
    }
}
