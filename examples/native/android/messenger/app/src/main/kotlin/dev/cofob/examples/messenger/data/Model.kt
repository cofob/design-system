package dev.cofob.examples.messenger.data

import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import kotlinx.serialization.Serializable

/**
 * @property username written after @ in a message.
 * @property lastSeen minutes before the start of the data.
 */
class Person(
    val id: String,
    val name: String,
    val username: String,
    val phone: String,
    val about: String = "",
    val online: Boolean = false,
    val lastSeen: Int = 0,
)

enum class ChatKind { Person, Group, Channel, Saved }

enum class Role { Owner, Admin, Member }

@Serializable
data class Member(val id: String, val role: Role = Role.Member)

/**
 * @property image source of a picture, see [FileStore]. Without it, the avatar shows the first letters.
 * @property members people of a group, without the user. A person chat has one.
 * @property readTime messages after this time are new.
 * @property replyTo message that the next message answers. It stays with the draft.
 */
@Serializable
data class Chat(
    val id: String,
    val kind: ChatKind,
    val title: String,
    val about: String = "",
    val image: String? = null,
    val members: List<Member> = emptyList(),
    val subscribers: Int = 0,
    val pinned: Boolean = false,
    val muted: Boolean = false,
    val archived: Boolean = false,
    val readTime: Long = 0,
    val markedUnread: Boolean = false,
    val draft: String = "",
    val replyTo: String? = null,
    val pinnedMessages: List<String> = emptyList(),
) {
    /** Only the owner writes in a channel. */
    val canWrite: Boolean get() = kind != ChatKind.Channel
}

@Serializable
data class Photo(val src: String, val alt: String, val width: Int = 1200, val height: Int = 800)

@Serializable
data class Video(val src: String, val label: String, val seconds: Int = 0, val poster: String? = null)

/** A file of the first data has no [src], so nobody can open it. */
@Serializable
data class FileItem(val id: String, val name: String, val size: Long, val src: String? = null)

@Serializable
data class Voice(val src: String, val seconds: Int, val waveform: List<Float>)

@Serializable
data class PollOption(val id: String, val label: String, val votes: Int = 0)

/** @property vote the answers of the user. */
@Serializable
data class Poll(
    val question: String,
    val options: List<PollOption>,
    val multiple: Boolean = false,
    val closed: Boolean = false,
    val vote: Set<String> = emptySet(),
)

@Serializable
data class Link(val url: String, val title: String, val description: String, val site: String, val image: String? = null)

@Serializable
data class Place(val name: String, val address: String)

/**
 * @property text Markdown.
 * @property sticker ID of a [Sticker].
 * @property contact ID of a [Person].
 */
@Serializable
data class Content(
    val text: String = "",
    val photos: List<Photo> = emptyList(),
    val video: Video? = null,
    val files: List<FileItem> = emptyList(),
    val voice: Voice? = null,
    val sticker: String? = null,
    val poll: Poll? = null,
    val link: Link? = null,
    val contact: String? = null,
    val place: Place? = null,
)

enum class MessageStatus { Sending, Sent, Read, Failed }

/**
 * @property replyTo ID of a message of the same chat.
 * @property forwardedFrom name of the first author.
 * @property event the text is a note in the center, such as "Ada created the group".
 * @property reactions people for each emoji.
 */
@Serializable
data class Message(
    val id: String,
    val author: String,
    val time: Long,
    val content: Content,
    val replyTo: String? = null,
    val forwardedFrom: String? = null,
    val event: Boolean = false,
    val edited: Boolean = false,
    val status: MessageStatus? = null,
    val reactions: Map<String, List<String>> = emptyMap(),
)

@Serializable
data class Folder(val id: String, val name: String, val chats: List<String> = emptyList())

/** @property activity people answer, write, and read. */
@Serializable
data class Settings(
    val systemStyle: Boolean = false,
    val colorMode: CfColorMode = CfColorMode.System,
    val density: CfDensity = CfDensity.Comfortable,
    val animations: Boolean = true,
    val notify: Boolean = false,
    val activity: Boolean = true,
)

/**
 * @property typing people who write now, for each chat.
 * @property events number of background events that ran.
 * @property lastChat the last chat of a wide window.
 */
data class MessengerState(
    val seededAt: Long,
    val chats: Map<String, Chat>,
    val messages: Map<String, List<Message>>,
    val folders: List<Folder>,
    val settings: Settings,
    val typing: Map<String, List<String>> = emptyMap(),
    val events: Int = 0,
    val lastChat: String = "ridge",
) {
    fun messages(chat: String): List<Message> = messages[chat].orEmpty()
}
