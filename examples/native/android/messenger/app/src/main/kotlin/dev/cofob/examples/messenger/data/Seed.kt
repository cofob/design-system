package dev.cofob.examples.messenger.data

import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId
import kotlin.time.Duration.Companion.minutes

/** The time of a message of the first data. */
private sealed interface Moment

private class MinutesAgo(val minutes: Int) : Moment

private class DaysAgo(val days: Int, val time: String) : Moment

private fun at(days: Int, time: String) = DaysAgo(days, time)

private fun ago(minutes: Int) = MinutesAgo(minutes)

/** The messages of one chat. */
private class Conversation(private val now: Long, private val zone: ZoneId) {
    val messages = mutableListOf<Message>()

    fun say(
        id: String,
        author: String,
        moment: Moment,
        text: String = "",
        content: Content = Content(),
        replyTo: String? = null,
        forwardedFrom: String? = null,
        event: Boolean = false,
        reactions: Map<String, List<String>> = emptyMap(),
    ) {
        val time = when (moment) {
            is MinutesAgo -> now - moment.minutes.minutes.inWholeMilliseconds

            is DaysAgo -> {
                val day = Instant.ofEpochMilli(now).atZone(zone).toLocalDate().minusDays(moment.days.toLong())
                day.atTime(LocalTime.parse(moment.time)).atZone(zone).toInstant().toEpochMilli()
            }
        }
        // Shortly after midnight, "yesterday evening" can be later than "some hours ago".
        val previous = messages.lastOrNull()?.time ?: 0
        messages += Message(
            id = id,
            author = author,
            time = maxOf(time, previous + 1.minutes.inWholeMilliseconds),
            content = if (text.isEmpty()) content else content.copy(text = text),
            replyTo = replyTo,
            forwardedFrom = forwardedFrom,
            event = event,
            status = if (author == ME) MessageStatus.Read else null,
            reactions = reactions,
        )
    }
}

private fun conversations(now: Long, zone: ZoneId): Map<String, List<Message>> {
    fun chat(lines: Conversation.() -> Unit) = Conversation(now, zone).apply(lines).messages
    return mapOf(
        "ridge" to chat {
            say("r1", "ada", at(6, "18:02"), "Ada created the group", event = true)
            say(
                "r2",
                "ada",
                at(6, "18:04"),
                "I want to walk the north ridge this month. It is **14 km** with 700 m up, and we need about six hours.",
            )
            say("r3", "tomas", at(6, "18:20"), "I am in. My boots need new laces.")
            say("r4", ME, at(6, "18:31"), "Me too. Which day?", reactions = mapOf("👍" to listOf("ada", "tomas")))
            say(
                "r5",
                "ada",
                at(5, "09:15"),
                content = Content(
                    poll = Poll(
                        "Which day is good for you?",
                        listOf(
                            PollOption("sat", "Saturday", 3),
                            PollOption("sun", "Sunday", 1),
                            PollOption("any", "Both are good", 1),
                        ),
                    ),
                ),
            )
            say("r6", "mei", at(5, "09:40"), "Saturday. On Sunday I am at my sister's place.")
            say(
                "r7",
                "leo",
                at(3, "20:11"),
                "The path from last year. The bridge is new.",
                Content(photos = listOf(Photos.ridge, Photos.forest, Photos.autumn, Photos.lake)),
                reactions = mapOf("😮" to listOf("ada", "mei"), "❤️" to listOf("tomas")),
            )
            say("r8", "mei", at(3, "20:19"), "The second one looks cold. Is that June?", replyTo = "r7")
            say("r9", "leo", at(3, "20:21"), "September, at six in the morning.")
            say(
                "r10",
                "ada",
                at(1, "19:30"),
                "Saturday it is. We meet here at **7:45**.",
                Content(place = Place("Millbrook station", "North exit, Station Road 1")),
            )
            say("r11", ME, at(1, "19:42"), "I can take two people in my car after that.", reactions = mapOf("🎉" to listOf("mei")))
            say("r12", "tomas", at(1, "19:58"), content = Content(voice = createVoice(3, 14)))
            say("r13", ME, at(1, "20:03"), "Yes, I have a second pair of poles.", replyTo = "r12")
            say("r14", "tomas", at(1, "20:04"), content = Content(sticker = "animated-chris/026"))
            say(
                "r15",
                "ada",
                ago(64),
                "What to bring:\n\n- 2 liters of water\n- a rain jacket\n- lunch\n- a lamp, in case we are slow",
            )
            say("r16", "mei", ago(41), "Do we need cash for the bus back?")
            say(
                "r17",
                "leo",
                ago(22),
                "No, cards work. The last bus leaves at 18:20.",
                replyTo = "r16",
                reactions = mapOf("👍" to listOf("mei", "ada")),
            )
            say("r18", "ada", ago(6), "@robin, can you take Mei and Leo in your car?")
            say("r19", "leo", ago(4), "I can also come by train, if that is easier.")
        },
        "ada" to chat {
            say("a1", "ada", at(8, "12:10"), "Do you still have the map of the north valley?")
            say("a2", ME, at(8, "12:26"), "Yes, here it is.")
            say("a3", ME, at(8, "12:26"), content = Content(files = listOf(FileItem("a3f", "north-valley.pdf", 4_820_113))))
            say("a4", "ada", at(8, "12:31"), "Perfect, thank you.", reactions = mapOf("👍" to listOf(ME)))
            say(
                "a5",
                "ada",
                at(2, "21:05"),
                "I read this before the last trip. It helped with my knees.",
                Content(
                    link = Link(
                        "https://example.com/walking-downhill",
                        "How to walk downhill",
                        "Short steps, soft knees, and poles that are a little longer than usual.",
                        "example.com",
                        "media/snow.webp",
                    ),
                ),
            )
            say("a6", ME, at(2, "21:22"), "Good. I will read it on the train.")
            say("a7", "ada", at(1, "20:30"), content = Content(voice = createVoice(11, 8)))
            say("a8", ME, at(1, "20:34"), "Around seven. I will write when I am on the bus.")
            say("a9", "ada", ago(52), "The lake this morning.", Content(photos = listOf(Photos.lake)))
            say("a10", ME, ago(48), "Is the water warm?", replyTo = "a9")
            say("a11", "ada", ago(47), "Twelve degrees. So, no.")
            say("a12", ME, ago(45), "😅")
        },
        "frontend" to createLongChat(now),
        "boat" to chat {
            say("b1", "tomas", at(4, "17:02"), "The hull is dry. We can paint on Friday.")
            val files = listOf(FileItem("b2a", "paint-list.xlsx", 18_220), FileItem("b2b", "invoice-0417.pdf", 96_400))
            say("b2", "leo", at(4, "17:40"), "The prices for both colors.", Content(files = files))
            say("b3", ME, at(4, "18:05"), "The second one. It is cheaper, and nobody sees the difference.")
            say("b4", "tomas", at(4, "18:06"), "Agreed.", reactions = mapOf("👍" to listOf("leo", ME)))
            say(
                "b5",
                "leo",
                ago(175),
                "It floats.",
                Content(video = Video("media/boat.webm", "Boat on the bay", 7, "media/boat.webp")),
                reactions = mapOf("🎉" to listOf("tomas"), "❤️" to listOf("tomas")),
            )
            say("b6", "tomas", ago(168), "And it is dry inside. I looked twice.")
        },
        "mei" to chat {
            say("m1", "mei", at(2, "14:12"), "How do I stop the text of this button from breaking into two lines?")
            say(
                "m2",
                ME,
                at(2, "14:20"),
                "Give the text its own line rule, and let the row wrap:\n\n" +
                    "```css\n.row {\n  flex-wrap: wrap;\n}\n.row > button {\n  white-space: nowrap;\n}\n```",
            )
            say("m3", "mei", at(2, "14:23"), content = Content(sticker = "animated-chris/004"))
            say("m4", "mei", at(2, "14:24"), "I looked for that for an hour. Thank you.")
            say("m5", ME, ago(133), "Are you in the office tomorrow?")
            say("m6", "mei", ago(121), "Yes, until four.")
            say("m7", "mei", ago(120), "Bring the blue cable, please.")
        },
        "trails" to chat {
            say("t1", CHANNEL, at(3, "07:00"), "**North ridge:** dry. The bridge at kilometer 6 is open again.")
            say(
                "t2",
                CHANNEL,
                at(2, "07:00"),
                "**High pass:** snow above 2100 m. Do not go without crampons.",
                Content(photos = listOf(Photos.snow)),
                reactions = mapOf("👍" to listOf("ada", "leo"), "😮" to listOf("mei")),
            )
            say("t3", CHANNEL, at(1, "07:00"), "**Lake path:** closed between the pier and the boat house until Friday.")
            say("t4", CHANNEL, ago(95), "**North ridge:** wind up to 45 km/h on Saturday afternoon. Start early.")
        },
        "saved" to chat {
            say("s1", ME, at(20, "10:12"), "Size of the shelf: 84 × 30 × 190 cm")
            say(
                "s2",
                ME,
                at(12, "22:40"),
                "The bread: 500 g flour, 380 g water, 10 g salt, 3 g yeast. 18 hours in the fridge.",
                forwardedFrom = "Nora Quist",
            )
            say("s3", ME, at(7, "08:15"), "For the wall in the kitchen", Content(photos = listOf(Photos.dunes, Photos.night)))
            say("s4", ME, at(1, "11:00"), "- [x] Call the dentist\n- [ ] Passport photos\n- [ ] Return the ladder to Tomas")
        },
        "sam" to chat {
            say("o1", "sam", at(1, "15:10"), "The new endpoint is on the test server.")
            say("o2", ME, at(1, "15:31"), "The first request takes four seconds. Is that expected?")
            say("o3", "sam", at(1, "15:33"), "No. It built the index on each start. Try again now.")
            say("o4", ME, at(1, "15:36"), "80 ms. Good.")
        },
        "jonas" to chat {
            say("j1", "jonas", at(9, "16:45"), "I am away until Monday. The keys are with Priya.")
            say("j2", ME, ago(380), "Can I use your desk this week? Mine is next to the drill.")
            messages[1] = messages[1].copy(status = MessageStatus.Sent)
        },
        "books" to chat {
            say("k1", "nora", at(14, "19:00"), "We finished the last chapter. What do we read next?")
            say(
                "k2",
                "nora",
                at(14, "19:02"),
                content = Content(
                    poll = Poll(
                        "The next book",
                        listOf(
                            PollOption("a", "The Glass Harbor", 4),
                            PollOption("b", "A Year of Small Roads", 6),
                            PollOption("c", "Notes on Salt", 2),
                        ),
                        multiple = true,
                        closed = true,
                        vote = setOf("b"),
                    ),
                ),
            )
            say("k3", "priya", at(13, "08:20"), "I have two copies. Who needs one?")
            say("k4", ME, at(13, "08:45"), "Me, please.")
            say("k5", "nora", ago(510), "Chapters 1 to 4 until Thursday?")
            say("k6", "priya", ago(502), "Yes. Chapter 3 is long.")
            say("k7", "nora", ago(498), "We meet at my place at seven. There is soup.")
            say("k8", "jonas", ago(490), "I bring bread.")
        },
        "priya" to chat {
            say("p1", "priya", at(3, "11:10"), "This is the person who repaired my roof.", Content(contact = "tomas"))
            say("p2", ME, at(3, "11:12"), "I know Tomas. We repair a boat together.")
            say("p3", "priya", at(3, "11:13"), content = Content(sticker = "ph-silver/016"))
        },
        "releases" to chat {
            say(
                "n1",
                CHANNEL,
                at(16, "10:00"),
                "**5.2**\n\n- The search finds words with typing errors\n- The export writes one file for each project",
            )
            say("n2", CHANNEL, at(4, "10:00"), "**5.2.1**\n\n- Fixed: the export stopped at 500 projects")
        },
        "nora" to chat {
            say("q1", "nora", at(31, "18:00"), "Do you have the bread recipe from the summer?")
            say("q2", ME, at(31, "18:22"), "You gave it to me. I will send it back.")
            say("q3", "nora", at(31, "18:23"), content = Content(sticker = "ph-silver/077"))
        },
        "flat" to chat {
            say("f1", "leo", at(64, "09:00"), "I gave the keys back. The deposit comes in two weeks.")
            say("f2", ME, at(63, "12:10"), "It is here. I sent you your half.")
        },
    )
}

private fun person(id: String) = Chat(id, ChatKind.Person, personName(id), members = listOf(Member(id)))

private fun group(id: String, title: String, vararg members: String) = Chat(
    id,
    ChatKind.Group,
    title,
    // The first one is the owner and the second one an admin.
    members = members.mapIndexed { index, member -> Member(member, Role.entries.getOrElse(index) { Role.Member }) },
)

private val chats = listOf(
    group("ridge", "Ridge walk", "ada", "tomas", "mei", "leo").copy(
        about = "North ridge on Saturday",
        image = "media/ridge.webp",
        pinned = true,
        pinnedMessages = listOf("r10"),
    ),
    person("ada").copy(pinned = true),
    group("frontend", "Frontend team", "mei", "sam", "priya").copy(about = "Questions, reviews, and releases"),
    group("boat", "Boat repair", "tomas", "leo").copy(image = "media/coast.webp"),
    person("mei").copy(draft = "Which one? I have"),
    Chat(
        "trails",
        ChatKind.Channel,
        "Trail conditions",
        about = "Each morning at seven",
        image = "media/snow.webp",
        subscribers = 4310,
        muted = true,
    ),
    Chat("saved", ChatKind.Saved, "Saved messages"),
    person("sam"),
    person("jonas"),
    group("books", "Book club", "nora", "priya", "jonas").copy(image = "media/autumn.webp", muted = true),
    person("priya"),
    Chat("releases", ChatKind.Channel, "Release notes", about = "Changes of each version", subscribers = 960),
    person("leo"),
    person("tomas"),
    person("nora").copy(archived = true),
    group("flat", "Old flat", "leo").copy(archived = true),
)

/** Number of new messages. */
private val unread = mapOf("ridge" to 2, "mei" to 2, "trails" to 1, "books" to 4)

val defaultFolders = listOf(
    Folder("work", "Work", listOf("frontend", "mei", "sam", "priya", "releases")),
    Folder("trips", "Trips", listOf("ridge", "boat", "trails")),
)

/** The same chats for each start time. */
fun createSeed(now: Long, zone: ZoneId): MessengerState {
    val messages = conversations(now, zone)
    return MessengerState(
        seededAt = now,
        chats = chats.associate { chat ->
            val list = messages[chat.id].orEmpty()
            chat.id to chat.copy(readTime = list.getOrNull(list.lastIndex - (unread[chat.id] ?: 0))?.time ?: now)
        },
        messages = messages,
        folders = defaultFolders,
        settings = Settings(),
    )
}
