package dev.cofob.examples.messenger

import android.graphics.ImageDecoder
import android.util.LruCache
import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.painter.BitmapPainter
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.res.painterResource
import dev.cofob.design.CfAvatar
import dev.cofob.design.CfSize
import dev.cofob.design.stickers.CfAnimatedSticker
import dev.cofob.design.stickers.CfAnimatedStickerModel
import dev.cofob.design.stickers.CfStickerPlayback
import dev.cofob.design.stickers.rememberCfStickerPainter
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.ME
import dev.cofob.examples.messenger.data.Sticker
import dev.cofob.examples.messenger.data.people
import dev.cofob.examples.messenger.store.FileStore
import java.io.IOException
import java.nio.ByteBuffer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Icon from Lucide. Without a [label], it is a decoration. */
@Composable
fun AppIcon(@DrawableRes id: Int, label: String? = null) = Icon(painterResource(id), label)

/** Longest side of a decoded picture in pixels. */
private const val MAX_SIDE = 1600
private const val CACHE_SIZE = 48 * 1024 * 1024

private val pictures = object : LruCache<String, ImageBitmap>(CACHE_SIZE) {
    override fun sizeOf(key: String, value: ImageBitmap) = value.width * value.height * 4
}

private fun decode(files: FileStore, src: String): ImageBitmap {
    val source = ImageDecoder.createSource(ByteBuffer.wrap(files.open(src).use { it.readBytes() }))
    val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
        val side = maxOf(info.size.width, info.size.height)
        if (side > MAX_SIDE) decoder.setTargetSize(info.size.width * MAX_SIDE / side, info.size.height * MAX_SIDE / side)
    }
    return bitmap.asImageBitmap()
}

/** The picture of a source, or null until it is there. */
@Composable
fun rememberPicture(files: FileStore, src: String?): Painter? {
    val picture by produceState(src?.let(pictures::get), src) {
        value = src?.let {
            pictures[it] ?: try {
                withContext(Dispatchers.IO) { decode(files, it) }.also { picture -> pictures.put(src, picture) }
            } catch (_: IOException) {
                null
            }
        }
    }
    return remember(picture) { picture?.let { BitmapPainter(it) } }
}

/** [rememberPicture] with an empty picture until it is there. */
@Composable
fun rememberPictureOrEmpty(files: FileStore, src: String): Painter = rememberPicture(files, src) ?: ColorPainter(Color.Transparent)

/** A picture or the first letters. A person who is online has a dot. */
@Composable
fun ChatAvatar(files: FileStore, chat: Chat, size: CfSize = CfSize.Md) {
    val online = chat.kind == ChatKind.Person && people[chat.members.firstOrNull()?.id]?.online == true
    CfAvatar(chat.title, image = rememberPicture(files, chat.image), contentDescription = null, size = size, dot = online, badgeLabel = "Online")
}

@Composable
fun PersonAvatar(id: String) {
    val person = people[id]
    CfAvatar(
        person?.name.orEmpty(),
        contentDescription = null,
        size = CfSize.Sm,
        dot = id != ME && person?.online == true,
        badgeLabel = "Online",
    )
}

/** Without a connection, the name replaces the picture. */
@Composable
fun StickerPicture(sticker: Sticker, modifier: Modifier = Modifier, animated: Boolean = true) {
    val firstFrame = sticker.firstFrame ?: sticker.src
    val moves = animated && sticker.firstFrame != null
    Box(modifier, Alignment.Center) {
        if (rememberCfStickerPainter(firstFrame) == null) {
            Text(sticker.label)
        } else {
            CfAnimatedSticker(
                CfAnimatedStickerModel(sticker.src, firstFrame),
                sticker.label,
                Modifier.fillMaxSize(),
                if (moves) CfStickerPlayback.Auto else CfStickerPlayback.Static,
            )
        }
    }
}
