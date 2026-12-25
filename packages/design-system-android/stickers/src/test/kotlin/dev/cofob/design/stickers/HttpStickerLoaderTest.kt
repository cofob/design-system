package dev.cofob.design.stickers

import java.io.IOException
import java.net.URLConnection
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class HttpStickerLoaderTest {
    @get:Rule
    val folder = TemporaryFolder()

    private var requests = 0

    private fun loader(size: Int) = HttpStickerLoader(folder.root) { url ->
        requests++
        object : URLConnection(url) {
            override fun connect() = Unit

            override fun getInputStream() = ByteArray(size).inputStream()
        }
    }

    @Test
    fun loadsAFileOneTime() = runTest {
        val loader = loader(size = 10)
        assertEquals(10, loader.load("https://example.com/a").size)
        assertEquals(10, loader.load("https://example.com/a").size)
        assertEquals(1, requests)
        assertEquals(10, loader.load("https://example.com/b").size)
        assertEquals(2, requests)
    }

    @Test
    fun onlyHttps() = runTest {
        for (url in listOf("http://example.com/a", "file:///a")) {
            assertTrue(url, runCatching { loader(size = 1).load(url) }.exceptionOrNull() is IllegalArgumentException)
        }
        assertEquals(0, requests)
    }

    @Test
    fun aLargeFileIsAnError() = runTest {
        assertTrue(runCatching { loader(size = 9_000_000).load("https://example.com/a") }.exceptionOrNull() is IOException)
        assertEquals(0, folder.root.list()?.size)
    }
}
