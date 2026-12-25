package dev.cofob.design.gallery.pages

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfChatAuthors
import dev.cofob.design.CfChatMessage
import dev.cofob.design.CfChatMessageStatus
import dev.cofob.design.CfChatMessageVariant
import dev.cofob.design.CfChatThread
import dev.cofob.design.CfKbd
import dev.cofob.design.CfLinkPreview
import dev.cofob.design.CfMessageComposer
import dev.cofob.design.CfMessageQuote
import dev.cofob.design.CfPanel
import dev.cofob.design.CfReaction
import dev.cofob.design.CfReactions
import dev.cofob.design.CfSize
import dev.cofob.design.cfChatThreadLabels
import dev.cofob.design.cfLinkStyles
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap
import dev.cofob.design.gallery.heart
import dev.cofob.design.gallery.lake
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset
import java.util.Locale
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ChatThreadExample() {
    CfChatThread(
        listOf(
            CfChatMessage("1", "Mira", "The build is green again.", timestamp = "09:41"),
            CfChatMessage("2", "Mira", "Can you review the notes?", timestamp = "09:42"),
            CfChatMessage("3", "Jonas", "Yes, I will do it before lunch.", timestamp = "09:44", own = true),
        ),
        label = "Release discussion",
    )
}

@Composable
fun ChatThreadAvatarsExample() {
    CfChatThread(listOf(CfChatMessage("1", "Fox", "I am at the gate.", avatar = lake())), label = "Garden chat")
}

@Composable
fun ChatThreadLinksExample() {
    val styles = cfLinkStyles()
    fun link(text: String, url: String) = buildAnnotatedString { withLink(LinkAnnotation.Url(url, styles)) { append(text) } }
    CfChatThread(
        listOf(
            CfChatMessage(
                "1",
                "Mira",
                buildAnnotatedString {
                    append("The report is ready.\n")
                    append(link("July report", "https://example.com/reports/july/"))
                },
            ),
            CfChatMessage("2", "Jonas", link("https://example.com/", "https://example.com/"), own = true),
        ),
        label = "Reports",
    )
}

@Composable
fun ChatThreadContentExample() {
    CfChatThread(
        listOf(
            CfChatMessage(
                "1",
                "Jonas",
                content = {
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("Press")
                        CfKbd("/")
                        Text("to search.")
                    }
                },
            ),
        ),
        label = "Tips",
    )
}

@Composable
fun ChatThreadPartsExample() {
    CfChatThread(
        listOf(
            CfChatMessage("route", "Ada", "Here is the route.", Instant.parse("2026-07-19T09:41:00Z")) {
                CfLinkPreview("Ten short walks", {}, description = "Routes that start at a station.", site = "walks.example")
                CfReactions(listOf(CfReaction("thumbs-up", "Thumbs up", "👍", 3)))
            },
            CfChatMessage("answer", "Jonas", time = Instant.parse("2026-07-19T09:42:00Z"), own = true) {
                CfMessageQuote("Ada", "Here is the route.")
                Text("Thank you!")
            },
        ),
        label = "Route",
        timeZone = ZoneOffset.UTC,
    )
}

@Composable
fun ChatThreadDatesExample() {
    CfChatThread(
        listOf(
            CfChatMessage("1", "Mira", "The build is green again.", Instant.parse("2026-07-19T16:20:00Z")),
            CfChatMessage("2", "Mira", "I will release it now.", Instant.parse("2026-07-20T07:05:00Z")),
            CfChatMessage("3", "Jonas", "Good.", Instant.parse("2026-07-20T07:12:00Z"), own = true),
        ),
        label = "Release dates",
        timeZone = ZoneId.of("Europe/Berlin"),
        locale = Locale.UK,
        dateLabels = mapOf(LocalDate.of(2026, 7, 20) to "Today"),
    )
}

@Composable
fun ChatThreadTypingExample() {
    CfChatThread(
        listOf(CfChatMessage("1", "Jonas", "When do we meet?", own = true)),
        label = "Meeting",
        typing = listOf("Mira", "Ada"),
    )
}

@Composable
fun ChatThreadStatusExample() {
    val scope = rememberCoroutineScope()
    var messages by remember {
        mutableStateOf(
            listOf(
                CfChatMessage("1", "Jonas", "I am on the train.", timestamp = "09:41", own = true, status = CfChatMessageStatus.Sent),
                CfChatMessage("2", "Jonas", "I will be late.", timestamp = "09:44", own = true, status = CfChatMessageStatus.Failed),
            ),
        )
    }
    fun setStatus(id: String, status: CfChatMessageStatus) {
        messages = messages.map { if (it.id == id) it.withStatus(status) else it }
    }
    CfChatThread(
        messages,
        label = "Travel",
        onRetry = {
            scope.launch {
                setStatus(it.id, CfChatMessageStatus.Sending)
                delay(1000)
                setStatus(it.id, CfChatMessageStatus.Sent)
            }
        },
    )
}

@Composable
fun ChatThreadActionsExample() {
    var answered by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfChatThread(
            listOf(
                CfChatMessage("1", "Mira", "The meeting is at ten."),
                CfChatMessage("2", "Jonas", "I will be there.", own = true),
            ),
            label = "Team",
            actions = {
                CfButton({ answered = it.text.text }, variant = CfButtonVariant.Ghost, size = CfSize.Sm) { Text("Answer") }
            },
        )
        if (answered.isNotEmpty()) Text("Answer to: $answered")
    }
}

@Composable
fun ChatThreadScrollableExample() {
    fun message(number: Int, text: String) = CfChatMessage("$number", "Mira", text)
    var messages by remember {
        val texts = listOf(
            "The tests run.",
            "Two tests fail.",
            "I look at the log.",
            "The port is in use.",
            "I changed the port.",
            "All tests pass.",
        )
        mutableStateOf(texts.mapIndexed(::message))
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfChatThread(messages, Modifier.heightIn(max = 256.dp), label = "Test run")
        Wrap {
            CfButton(
                {
                    val first = messages.first().id.toInt()
                    messages = (3 downTo 1).map { message(first - it, "An older message.") } + messages
                },
                variant = CfButtonVariant.Secondary,
            ) { Text("Load older messages") }
            CfButton(
                { messages = messages + message(messages.last().id.toInt() + 1, "The next run starts.") },
                variant = CfButtonVariant.Secondary,
            ) { Text("Receive a message") }
        }
    }
}

@Composable
fun ChatThreadComposerExample() {
    val scope = rememberCoroutineScope()
    var typing by remember { mutableStateOf(emptyList<String>()) }
    var messages by remember { mutableStateOf(listOf(CfChatMessage("1", "Mira", "Hello. What is the order number?"))) }
    fun add(author: String, text: String, own: Boolean = false) {
        messages = messages + CfChatMessage("${messages.size + 1}", author, text, own = own)
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfChatThread(messages, label = "Support", typing = typing)
        CfMessageComposer(
            label = "Message to support",
            onSend = {
                add("Jonas", it, own = true)
                typing = listOf("Mira")
                scope.launch {
                    delay(1500)
                    typing = emptyList()
                    add("Mira", "Thank you. I will check it.")
                }
                true
            },
        )
    }
}

@Composable
fun ChatThreadPanelExample() {
    var messages by remember {
        mutableStateOf(
            listOf(
                CfChatMessage("1", "Mira", "The tests run."),
                CfChatMessage("2", "Mira", "Two tests fail."),
                CfChatMessage("3", "Jonas", "The port is in use.", own = true),
                CfChatMessage("4", "Mira", "All tests pass."),
            ),
        )
    }
    CfPanel(
        title = "Tests",
        modifier = Modifier.height(400.dp),
        padded = false,
        scrollable = false,
        footer = {
            CfMessageComposer(
                modifier = Modifier.padding(12.dp),
                label = "Message to tests",
                onSend = {
                    messages = messages + CfChatMessage("${messages.size + 1}", "Jonas", it, own = true)
                    true
                },
            )
        },
    ) {
        CfChatThread(messages, label = "Messages in tests", fullHeight = true)
    }
}

@Composable
fun ChatThreadLabelsExample() {
    var status by remember { mutableStateOf(CfChatMessageStatus.Failed) }
    CfChatThread(
        listOf(
            CfChatMessage("1", "Jonas", "Ich komme später.", Instant.parse("2026-07-20T07:12:00Z"), own = true, status = status),
        ),
        label = "Reise",
        locale = Locale.GERMAN,
        timeZone = ZoneId.of("Europe/Berlin"),
        typing = listOf("Mira"),
        onRetry = { status = CfChatMessageStatus.Sent },
        labels = cfChatThreadLabels(
            sending = "Wird gesendet",
            sent = "Gesendet",
            failed = "Nicht gesendet",
            retry = "Erneut senden",
            newMessages = "Neue Nachrichten",
            typing = { "${it.joinToString()} schreibt" },
        ),
    )
}

@Composable
fun ChatThreadTypesExample() {
    CfChatThread(
        listOf(
            CfChatMessage("joined", "Ada", "Ada joined the group", variant = CfChatMessageVariant.Event),
            CfChatMessage("photo", "Ada", variant = CfChatMessageVariant.Plain) {
                Image(heart(), contentDescription = "Red heart", Modifier.size(100.dp))
            },
            CfChatMessage(
                "plan",
                "Jonas",
                "We start at eleven.",
                Instant.parse("2026-07-19T09:41:00Z"),
                own = true,
                status = CfChatMessageStatus.Read,
                edited = true,
            ),
        ),
        label = "Walk",
        timeZone = ZoneOffset.UTC,
    )
}

@Composable
fun ChatThreadAuthorsExample() {
    CfChatThread(
        listOf(CfChatMessage("1", "Ada", "Are you at home?"), CfChatMessage("2", "Jonas", "In ten minutes.", own = true)),
        label = "Ada",
        authors = CfChatAuthors.None,
    )
}

@Composable
fun ChatThreadUnreadExample() {
    CfChatThread(
        List(12) { CfChatMessage("${it + 1}", if (it % 3 == 0) "Noor" else "Ada", "Message ${it + 1}") },
        Modifier.heightIn(max = 256.dp),
        label = "Garden",
        unreadFrom = "6",
        onJumpToEnd = {},
    )
}

@Composable
fun ChatThreadSelectionExample() {
    var selected by remember { mutableStateOf(setOf("1")) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfChatThread(
            listOf(CfChatMessage("1", "Ada", "The door code is 4711."), CfChatMessage("2", "Jonas", "Thank you.", own = true)),
            label = "House",
            selected = selected,
            onSelectedChange = { selected = it },
        )
        Text("${selected.size} selected")
    }
}

@Composable
fun ChatThreadLongExample() {
    val all = remember {
        List(10_000) { CfChatMessage("${it + 1}", if (it % 5 == 0) "Jonas" else "Ada", "Message ${it + 1}", own = it % 5 == 0) }
    }
    CfChatThread(all, Modifier.heightIn(max = 320.dp), label = "Project", focusableMessages = true, onJumpToEnd = {})
}

val ChatThreadPage = Page(
    "ChatThread",
    listOf(
        Example("Basic") { ChatThreadExample() },
        Example("Avatars") { ChatThreadAvatarsExample() },
        Example("Links") { ChatThreadLinksExample() },
        Example("Rich content") { ChatThreadContentExample() },
        Example("Quote, link, and reactions") { ChatThreadPartsExample() },
        Example("Dates") { ChatThreadDatesExample() },
        Example("Typing") { ChatThreadTypingExample() },
        Example("Send status") { ChatThreadStatusExample() },
        Example("Message actions") { ChatThreadActionsExample() },
        Example("Scrollable") { ChatThreadScrollableExample() },
        Example("With a composer") { ChatThreadComposerExample() },
        Example("In a panel") { ChatThreadPanelExample() },
        Example("Translated") { ChatThreadLabelsExample() },
        Example("Message types") { ChatThreadTypesExample() },
        Example("Without names") { ChatThreadAuthorsExample() },
        Example("New messages") { ChatThreadUnreadExample() },
        Example("Selected messages") { ChatThreadSelectionExample() },
        Example("Long conversation") { ChatThreadLongExample() },
    ),
)
