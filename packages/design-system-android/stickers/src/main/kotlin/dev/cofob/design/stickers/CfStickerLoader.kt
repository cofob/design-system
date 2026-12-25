package dev.cofob.design.stickers

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.net.URI
import java.net.URL
import java.net.URLConnection
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.MessageDigest
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Loads the file of a sticker. An application can use its own HTTP client. */
public fun interface CfStickerLoader {
    /** Throws an exception if there is no file. */
    public suspend fun load(url: String): ByteArray
}

/** Another loader for the stickers. The default loader takes files over HTTPS and keeps them in the cache of the application. */
public val LocalCfStickerLoader: ProvidableCompositionLocal<CfStickerLoader?> = staticCompositionLocalOf { null }

@Composable
internal fun stickerLoader(): CfStickerLoader {
    val context = LocalContext.current
    return LocalCfStickerLoader.current ?: remember(context) { HttpStickerLoader(File(context.cacheDir, "cofob-stickers")) }
}

private const val MAX_FILE = 8 * 1024 * 1024
private const val MAX_CACHE = 64L * 1024 * 1024
private const val TIMEOUT = 15_000

/** The files never change, so that a file in the cache is always correct. */
internal class HttpStickerLoader(
    private val cache: File,
    private val open: (URL) -> URLConnection = { it.openConnection() },
) : CfStickerLoader {
    override suspend fun load(url: String): ByteArray = withContext(Dispatchers.IO) {
        require(url.startsWith("https://")) { "Not an HTTPS address: $url" }
        val file = File(cache, sha256(url))
        if (file.exists()) {
            val _ = file.setLastModified(System.currentTimeMillis())
            file.readBytes()
        } else {
            download(url).also { save(it, file) }
        }
    }

    private fun download(url: String): ByteArray {
        val connection = open(URI(url).toURL())
        connection.connectTimeout = TIMEOUT
        connection.readTimeout = TIMEOUT
        return connection.getInputStream().use { it.readLimited(MAX_FILE) }
    }

    /** Works without the cache if the disk is full. */
    private fun save(bytes: ByteArray, file: File) {
        try {
            Files.createDirectories(cache.toPath())
            val part = File.createTempFile("part", null, cache)
            part.writeBytes(bytes)
            Files.move(part.toPath(), file.toPath(), StandardCopyOption.REPLACE_EXISTING)
            trim()
        } catch (_: IOException) {
        }
    }

    private fun trim() {
        var size = 0L
        for (file in cache.listFiles().orEmpty().sortedByDescending { it.lastModified() }) {
            size += file.length()
            if (size > MAX_CACHE) Files.deleteIfExists(file.toPath())
        }
    }
}

private fun sha256(text: String) =
    MessageDigest.getInstance("SHA-256").digest(text.encodeToByteArray()).joinToString("") { "%02x".format(it) }

internal fun InputStream.readLimited(limit: Int): ByteArray {
    val bytes = ByteArrayOutputStream()
    val buffer = ByteArray(16 * 1024)
    while (true) {
        val count = read(buffer)
        if (count < 0) return bytes.toByteArray()
        bytes.write(buffer, 0, count)
        if (bytes.size() > limit) throw IOException("The file is too large")
    }
}
