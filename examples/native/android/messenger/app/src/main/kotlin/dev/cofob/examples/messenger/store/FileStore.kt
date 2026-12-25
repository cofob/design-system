package dev.cofob.examples.messenger.store

import android.content.Context
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.OpenableColumns
import androidx.core.content.FileProvider
import androidx.core.net.toUri
import dev.cofob.examples.messenger.data.VOICE_PREFIX
import dev.cofob.examples.messenger.data.Voice
import dev.cofob.examples.messenger.data.createVoiceSound
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.util.UUID

/** A copy of a file that a person added. [width] and [height] are 0 if it is not a picture. */
@Serializable
data class StoredFile(val src: String, val name: String, val size: Long, val type: String, val width: Int = 0, val height: Int = 0) {
    val isPhoto: Boolean get() = width > 0
}

class TooLargeException : IOException()

/** Larger files would fill the storage of the device. */
private const val MAX_SIZE = 25_000_000L
private const val PREFIX = "file:"

/**
 * Photos, files, and voice messages. A source is the path of an asset, `file:` with the name of a file that a person
 * added, or `voice:` for a sound that the app makes.
 */
class FileStore(private val context: Context) {
    private val folder = File(context.filesDir, "files").apply { mkdirs() }
    private val sounds = File(context.cacheDir, "sounds").apply { mkdirs() }

    /** Copies a file, because the permission for its address ends with the app. */
    suspend fun add(uri: Uri): StoredFile = withContext(Dispatchers.IO) {
        val resolver = context.contentResolver
        val name = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        } ?: uri.lastPathSegment ?: "File"
        val type = resolver.getType(uri).orEmpty()
        val file = create(name.substringAfterLast('.', ""))
        try {
            val input = resolver.openInputStream(uri) ?: throw IOException("No data in $uri")
            input.use { copy(it, file) }
        } catch (error: IOException) {
            file.delete()
            throw error
        }
        val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        if (type.startsWith("image/")) BitmapFactory.decodeFile(file.path, size)
        StoredFile(source(file), name, file.length(), type, size.outWidth.coerceAtLeast(0), size.outHeight.coerceAtLeast(0))
    }

    private fun copy(input: InputStream, file: File) = file.outputStream().use { output ->
        val buffer = ByteArray(64 * 1024)
        var size = 0L
        while (true) {
            val count = input.read(buffer)
            if (count < 0) break
            size += count
            if (size > MAX_SIZE) throw TooLargeException()
            output.write(buffer, 0, count)
        }
    }

    /** A new file, for example for a recording. */
    fun create(extension: String): File = File(folder, UUID.randomUUID().toString() + if (extension.isEmpty()) "" else ".$extension")

    fun source(file: File): String = PREFIX + file.name

    private fun file(src: String) = File(folder, src.removePrefix(PREFIX))

    fun open(src: String): InputStream = if (src.startsWith(PREFIX)) file(src).inputStream() else context.assets.open(src)

    /** Address for the player. */
    fun playerUri(src: String): Uri = if (src.startsWith(PREFIX)) file(src).toUri() else "asset:///$src".toUri()

    suspend fun voiceUri(voice: Voice): Uri = withContext(Dispatchers.IO) {
        if (!voice.src.startsWith(VOICE_PREFIX)) return@withContext playerUri(voice.src)
        val file = File(sounds, "${voice.src.removePrefix(VOICE_PREFIX)}.wav")
        if (!file.exists()) file.writeBytes(createVoiceSound(voice))
        file.toUri()
    }

    /** Address that another app can read. */
    fun sharedUri(src: String, name: String): Uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file(src), name)

    fun remove(src: String) {
        if (src.startsWith(PREFIX)) file(src).delete()
    }

    fun clear() {
        folder.listFiles()?.forEach { it.delete() }
    }

    fun size(): Long = folder.listFiles()?.sumOf { it.length() } ?: 0
}
