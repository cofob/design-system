package dev.cofob.examples.messenger.conversation

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.webkit.MimeTypeMap
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.net.toUri
import dev.cofob.design.CfAttachment
import dev.cofob.design.CfAttachmentList
import dev.cofob.design.CfAudioPlayer
import dev.cofob.design.CfLightbox
import dev.cofob.design.CfLightboxImage
import dev.cofob.design.CfLinkPreview
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfMediaGrid
import dev.cofob.design.CfMediaGridItem
import dev.cofob.design.CfMediaGridVariant
import dev.cofob.design.CfMessageQuote
import dev.cofob.design.CfPoll
import dev.cofob.design.CfPollOption
import dev.cofob.design.CfProseSize
import dev.cofob.design.CfReaction
import dev.cofob.design.CfReactions
import dev.cofob.design.CfResponsiveImage
import dev.cofob.design.CfTypography
import dev.cofob.design.CfVideoPlayer
import dev.cofob.design.CofobTheme
import dev.cofob.design.markdown.CfMarkdown
import dev.cofob.design.markdown.CfMarkdownFeatures
import dev.cofob.design.media.rememberCfMediaPlayer
import dev.cofob.examples.messenger.App
import dev.cofob.examples.messenger.AppDialog
import dev.cofob.examples.messenger.AppIcon
import dev.cofob.examples.messenger.PersonAvatar
import dev.cofob.examples.messenger.R
import dev.cofob.examples.messenger.StickerPicture
import dev.cofob.examples.messenger.Target
import dev.cofob.examples.messenger.authorName
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.FileItem
import dev.cofob.examples.messenger.data.Link
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Message
import dev.cofob.examples.messenger.data.Photo
import dev.cofob.examples.messenger.data.Place
import dev.cofob.examples.messenger.data.Video
import dev.cofob.examples.messenger.data.Voice
import dev.cofob.examples.messenger.data.emojiLabel
import dev.cofob.examples.messenger.data.findSticker
import dev.cofob.examples.messenger.data.findUsername
import dev.cofob.examples.messenger.data.firstName
import dev.cofob.examples.messenger.data.people
import dev.cofob.examples.messenger.linkTo
import dev.cofob.examples.messenger.parseLink
import dev.cofob.examples.messenger.rememberPicture
import dev.cofob.examples.messenger.rememberPictureOrEmpty
import dev.cofob.examples.messenger.store.FileStore
import dev.cofob.examples.messenger.summarize
import kotlin.time.Duration.Companion.seconds

private val features = CfMarkdownFeatures(tables = false, footnotes = false, images = false)
private val markdown = Regex("[*_~`#>\\[\\]|<\\\\@]|https?:|www\\.|^\\s*(?:[-+]|\\d+[.)])\\s|\\n\\n", RegexOption.MULTILINE)
private val username = Regex("(```[\\s\\S]*?```|`[^`]*`)|(?<=^|[\\s(])@(\\w+)")
private val emoji = Regex("(?:[\\p{IsEmoji_Presentation}\\p{IsExtended_Pictographic}]\\p{IsEmoji_Modifier}?\\uFE0F?(?:\\u200D\\p{IsExtended_Pictographic}\\uFE0F?)*\\s*){1,3}")

/** Most messages have no marks, and the parser is not necessary for them. */
val Message.hasMarkdown: Boolean get() = markdown.containsMatchIn(content.text)

/** One to three emoji without text are large. */
val Message.isLargeEmoji: Boolean get() = replyTo == null && forwardedFrom == null && emoji.matches(content.text)

/** A sticker or an emoji without a bubble. */
val Message.isPlain: Boolean get() = isLargeEmoji || content.sticker != null && replyTo == null && forwardedFrom == null

/** Makes links from names such as @ada. Code stays as it is. */
private fun linkNames(text: String) = username.replace(text) { match ->
    val person = if (match.groups[1] == null) findUsername(match.groupValues[2]) else null
    if (person == null) match.value else "[${match.value}](${linkTo(person.id)})"
}

@Composable
private fun MessageText(app: App, text: String) {
    val browser = LocalUriHandler.current
    CfMarkdown(
        remember(text) { linkNames(text) },
        size = CfProseSize.Full,
        breaks = true,
        features = features,
        linkProtocols = listOf("http", "https", "mailto", "tel", "cofob-messenger"),
        onLinkClick = { url ->
            val link = parseLink(url.toUri())
            if (link == null) browser.openUri(url) else app.openPerson(link.first)
        },
    )
}

/** The content of a message: the photos before the text, and the reactions at the end. */
@Composable
fun ColumnScope.MessageBody(app: App, chat: Chat, message: Message, original: Message?) {
    val content = message.content
    val files = app.messenger.files
    message.forwardedFrom?.let {
        Text("Forwarded from $it", color = CofobTheme.colors.textMuted, style = CfTypography.textSm)
    }
    if (message.replyTo != null) Quote(app, chat, original)
    if (content.photos.isNotEmpty()) Photos(files, content.photos)
    content.video?.let { VideoMessage(files, it) }
    content.voice?.let { VoiceMessage(files, it) }
    if (content.files.isNotEmpty()) Files(app, content.files)
    content.sticker?.let(::findSticker)?.let { sticker ->
        val open = Modifier.clickable(onClickLabel = "Show source", role = Role.Button) {
            app.navigator.dialog = AppDialog.ShowSticker(sticker.id)
        }
        StickerPicture(sticker, Modifier.size(160.dp).then(open))
    }
    when {
        content.text.isEmpty() -> {}
        message.isLargeEmoji -> Text(content.text, fontSize = 48.sp, lineHeight = 58.sp)
        message.hasMarkdown -> MessageText(app, content.text)
        else -> Text(content.text)
    }
    content.poll?.let { poll ->
        CfPoll(
            poll.question,
            poll.options.map { CfPollOption(it.id, it.label, it.votes) },
            poll.vote,
            { app.messenger.vote(chat.id, message.id, it) },
            multiple = poll.multiple,
            closed = poll.closed,
        )
    }
    content.link?.let { SharedLink(files, it) }
    content.contact?.let { Contact(app, it) }
    content.place?.let { PlaceMessage(it) }
    if (message.reactions.isNotEmpty()) {
        CfReactions(
            message.reactions.map { (id, names) ->
                CfReaction(id, emojiLabel(id), id, names.size, ME in names, names.joinToString(transform = ::firstName))
            },
            onToggle = { app.messenger.toggleReaction(chat.id, message.id, it) },
        )
    }
}

@Composable
private fun Quote(app: App, chat: Chat, original: Message?) {
    if (original == null) {
        CfMessageQuote("Deleted message", "")
    } else {
        CfMessageQuote(authorName(chat, original), summarize(original), onClick = {
            app.navigator.target = Target(chat.id, original.id)
        })
    }
}

@Composable
fun Photos(files: FileStore, photos: List<Photo>, grid: Boolean = photos.size > 1) {
    var open by rememberSaveable { mutableStateOf<Int?>(null) }
    if (!grid) {
        val photo = photos.single()
        CfResponsiveImage(
            rememberPictureOrEmpty(files, photo.src),
            photo.alt,
            Modifier.clickable(onClickLabel = "Open") { open = 0 },
            // A tall picture does not fill the screen.
            aspectRatio = (photo.width.toFloat() / photo.height).coerceAtLeast(0.75f),
        )
    } else {
        CfMediaGrid(variant = CfMediaGridVariant.Tiles) {
            photos.forEachIndexed { index, photo ->
                CfMediaGridItem(rememberPictureOrEmpty(files, photo.src), photo.alt, onClick = { open = index })
            }
        }
    }
    CfLightbox(photos.map { CfLightboxImage(it.alt) { rememberPictureOrEmpty(files, it.src) } }, open, { open = it })
}

@Composable
private fun VideoMessage(files: FileStore, video: Video) {
    val player = rememberCfMediaPlayer(remember(video.src) { files.playerUri(video.src) })
    CfVideoPlayer(player, video.label, durationHint = video.seconds.seconds, poster = rememberPicture(files, video.poster))
}

@Composable
private fun VoiceMessage(files: FileStore, voice: Voice) {
    val uri by produceState<Uri?>(null, voice.src) { value = files.voiceUri(voice) }
    val player = rememberCfMediaPlayer(uri ?: Uri.EMPTY)
    CfAudioPlayer(player, enabled = uri != null, durationHint = voice.seconds.seconds, waveform = voice.waveform)
}

@Composable
fun Files(app: App, items: List<FileItem>) {
    val context = LocalContext.current
    CfAttachmentList(
        items.map { CfAttachment(it.id, it.name, it.size) },
        onClick = { id: String ->
            val file = items.first { it.id == id }
            when {
                file.src == null -> app.toasts.show("The file is not on this device")
                !openFile(context, app.messenger.files, file) -> app.toasts.show("No app can open this file")
            }
        }.takeIf { items.any { it.src != null } },
    )
}

/** Opens a file in another app. False if there is none. */
private fun openFile(context: Context, files: FileStore, file: FileItem): Boolean {
    val type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.name.substringAfterLast('.', "").lowercase())
    val view = Intent(Intent.ACTION_VIEW)
        .setDataAndType(files.sharedUri(file.src ?: return false, file.name), type ?: "*/*")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    return try {
        context.startActivity(view)
        true
    } catch (_: ActivityNotFoundException) {
        false
    }
}

@Composable
fun SharedLink(files: FileStore, link: Link) {
    val browser = LocalUriHandler.current
    CfLinkPreview(
        link.title,
        { browser.openUri(link.url) },
        description = link.description,
        site = link.site,
        image = rememberPicture(files, link.image),
    )
}

@Composable
private fun Contact(app: App, id: String) {
    val person = people[id] ?: return
    CfList(listOf(CfListItem(id, person.name, person.phone, { PersonAvatar(id) }) { app.openPerson(id) }))
}

@Composable
private fun PlaceMessage(place: Place) =
    CfList(listOf(CfListItem("place", place.name, place.address, { AppIcon(R.drawable.ic_map_pin) })))
