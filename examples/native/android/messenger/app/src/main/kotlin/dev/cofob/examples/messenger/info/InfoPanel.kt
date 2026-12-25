package dev.cofob.examples.messenger.info

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import dev.cofob.design.CfBadge
import dev.cofob.design.CfDescription
import dev.cofob.design.CfDescriptionList
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfPanel
import dev.cofob.design.CfSize
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTab
import dev.cofob.design.CfTabs
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.ChatAvatar
import dev.cofob.examples.messenger.PersonAvatar
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.chats.IconAction
import dev.cofob.examples.messenger.conversation.Files
import dev.cofob.examples.messenger.conversation.Photos
import dev.cofob.examples.messenger.conversation.SharedLink
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.MessengerState
import dev.cofob.examples.messenger.data.Role
import dev.cofob.examples.messenger.data.people
import dev.cofob.examples.messenger.data.personName
import dev.cofob.examples.messenger.describeChat

/** The information as a column of a wide window. */
@Composable
fun InfoPanel(app: App, state: MessengerState, chat: Chat, onClose: () -> Unit) =
    CfPanel(title = "Information", actions = { IconAction("Close information", R.drawable.ic_x, onClick = onClose) }) {
        InfoContent(app, state, chat)
    }

@Composable
fun InfoContent(app: App, state: MessengerState, chat: Chat) {
    val metrics = CofobTheme.metrics
    Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space4)) {
        Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space1), Alignment.CenterHorizontally) {
            ChatAvatar(app.messenger.files, chat, CfSize.Lg)
            CfHeading(chat.title, level = 3, size = CfHeadingSize.Md)
            Text(describeChat(chat), color = CofobTheme.colors.textMuted, style = CfTypography.textSm)
        }
        if (chat.about.isNotEmpty()) CfDescriptionList(listOf(CfDescription("About", chat.about)))
        if (chat.kind == ChatKind.Person) chat.members.firstOrNull()?.let { PersonDetails(it.id) }
        if (chat.kind != ChatKind.Saved) {
            CfSwitch(!chat.muted, { on -> app.messenger.updateChat(chat.id) { it.copy(muted = !on) } }, "Notifications")
        }
        if (chat.kind == ChatKind.Group) Members(app, chat)
        Shared(app, state, chat)
    }
}

@Composable
private fun PersonDetails(id: String) {
    val person = people[id] ?: return
    CfDescriptionList(
        listOfNotNull(
            CfDescription("Phone", person.phone),
            CfDescription("Username", "@${person.username}"),
            person.about.takeIf { it.isNotEmpty() }?.let { CfDescription("About", it) },
        ),
    )
}

@Composable
private fun Members(app: App, chat: Chat) = Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space1)) {
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
        CfHeading("${chat.members.size + 1} members", level = 3, size = CfHeadingSize.Sm)
        IconAction("Add members", R.drawable.ic_user_plus) { app.navigator.dialog = AppDialog.AddMembers(chat.id) }
    }
    val members = chat.members.map { (id, role) ->
        CfListItem(
            id,
            personName(id),
            leading = { PersonAvatar(id) },
            trailing = {
                if (role == Role.Member) {
                    IconAction("Remove ${personName(id)}", R.drawable.ic_user_minus) { app.messenger.removeMember(chat.id, id) }
                } else {
                    CfBadge(role.name, size = CfSize.Sm)
                }
            },
            onClick = { app.openPerson(id) },
        )
    }
    CfList(listOf(CfListItem(ME, "You", leading = { PersonAvatar(ME) })) + members, label = "Members")
}

/** Photos, files, and links of the chat. Only kinds that exist have a tab. */
@Composable
private fun Shared(app: App, state: MessengerState, chat: Chat) {
    val messages = state.messages(chat.id)
    val newest = remember(messages) { messages.asReversed().map { it.content } }
    val photos = remember(newest) { newest.flatMap { it.photos } }
    val files = remember(newest) { newest.flatMap { it.files } }
    val links = remember(newest) { newest.mapNotNull { it.link } }
    val tabs = buildList {
        if (photos.isNotEmpty()) add(CfTab("photos", "Photos") { Photos(app.messenger.files, photos, grid = true) })
        if (files.isNotEmpty()) add(CfTab("files", "Files") { Files(app, files) })
        if (links.isNotEmpty()) {
            add(
                CfTab("links", "Links") {
                    Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
                        links.forEach { SharedLink(app.messenger.files, it) }
                    }
                },
            )
        }
    }
    if (tabs.size > 1) {
        CfTabs(tabs, label = "Shared")
    } else {
        tabs.forEach { tab ->
            Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space2)) {
                CfHeading(tab.label, level = 3, size = CfHeadingSize.Sm)
                tab.content()
            }
        }
    }
}
