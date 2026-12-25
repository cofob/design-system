package dev.cofob.design

import android.app.Activity
import android.content.ClipData
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Intent
import android.database.MatrixCursor
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.core.app.ActivityOptionsCompat
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.robolectric.RuntimeEnvironment
import org.robolectric.shadows.ShadowContentResolver

class CfFileUploadTest(style: CfStyle) : StyleTest(style) {
    private val launched = mutableListOf<Intent>()
    private var result = Intent()
    private var files by mutableStateOf(emptyList<CfFile>())

    /** Answers each launch with [result]. */
    private val registryOwner = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(
                requestCode: Int,
                contract: ActivityResultContract<I, O>,
                input: I,
                options: ActivityOptionsCompat?,
            ) {
                launched += contract.createIntent(RuntimeEnvironment.getApplication(), input)
                dispatchResult(requestCode, Activity.RESULT_OK, result)
            }
        }
    }

    private fun upload(content: @Composable () -> Unit) = setContent {
        CompositionLocalProvider(LocalActivityResultRegistryOwner provides registryOwner, content = content)
    }

    private fun answer(vararg uris: Uri) {
        result = Intent().apply {
            clipData = ClipData("", arrayOf(), ClipData.Item(uris[0])).apply {
                uris.drop(1).forEach { addItem(ClipData.Item(it)) }
            }
        }
    }

    private fun uri(name: String): Uri = Uri.parse("content://files/$name")

    private fun waitFor(condition: () -> Boolean) = rule.waitUntil(5000, condition)

    @Test
    fun addsFiles() {
        upload { CfFileUpload(files, { files = it }, label = "Logs", multiple = true, maxFiles = 2) }
        answer(uri("a.log"))
        rule.onNodeWithContentDescription("Logs, Choose files").performClick()
        waitFor { files.size == 1 }
        assertEquals(Intent.ACTION_OPEN_DOCUMENT, launched.single().action)
        assertTrue(launched.single().getBooleanExtra(Intent.EXTRA_ALLOW_MULTIPLE, false))
        answer(uri("a.log"), uri("b.log"), uri("c.log"))
        rule.onNodeWithContentDescription("Logs, Choose files").performClick()
        waitFor { files.size == 2 }
        assertEquals(listOf("a.log", "b.log"), files.map { it.name })
        rule.onNodeWithText("Some files exceed the upload limit.").assertExists()
        rule.onNodeWithContentDescription("Remove a.log").performClick()
        rule.runOnIdle { assertEquals(listOf("b.log"), files.map { it.name }) }
    }

    @Test
    fun opensThePhotoPickerForImages() {
        upload { CfFileUpload(files, { files = it }, label = "Photo", accept = listOf("image/*")) }
        answer(uri("a.png"))
        rule.onNodeWithContentDescription("Photo, Choose a file").performClick()
        waitFor { files.size == 1 }
        val intent = launched.single()
        assertEquals("image/*", intent.type)
        assertFalse(intent.action == Intent.ACTION_GET_CONTENT)
    }

    @Test
    fun refusesOtherTypesAndLargeFiles() {
        val provider = object : ContentProvider() {
            override fun onCreate() = true

            override fun getType(uri: Uri) = if (uri.path!!.endsWith("csv")) "text/csv" else "text/plain"

            override fun query(uri: Uri, p: Array<String>?, s: String?, a: Array<String>?, o: String?) =
                MatrixCursor(arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)).apply {
                    addRow(arrayOf<Any>(uri.lastPathSegment!!, if ("large" in uri.path!!) 5000 else 10))
                }

            override fun insert(uri: Uri, values: ContentValues?) = null

            override fun delete(uri: Uri, s: String?, a: Array<String>?) = 0

            override fun update(uri: Uri, values: ContentValues?, s: String?, a: Array<String>?) = 0
        }
        ShadowContentResolver.registerProviderInternal("files", provider)
        upload {
            CfFileUpload(
                files,
                { files = it },
                label = "Data",
                accept = listOf("text/csv"),
                multiple = true,
                maxSize = 1000,
            )
        }
        answer(uri("a.csv"), uri("b.txt"), uri("large.csv"))
        rule.onNodeWithContentDescription("Data, Choose files").performClick()
        waitFor { files.isNotEmpty() }
        assertEquals(listOf("a.csv"), files.map { it.name })
        assertEquals(10L, files.single().size)
        rule.onNodeWithText("2 files were not accepted.").assertExists()
    }

    @Test
    fun uploadStates() {
        val retried = mutableListOf<CfFile>()
        val (first, second) = listOf("a.log", "b.log").map { CfFile(uri(it), it, 10) }
        upload {
            CfFileUpload(
                listOf(first, second),
                {},
                label = "Logs",
                fileState = { if (it == first) CfFileState(0.6f) else CfFileState(error = "Offline") },
                onRetry = { retried += it },
            )
        }
        rule.onNodeWithText("60%", substring = true).assertExists()
        rule.onNodeWithText("Offline").assertExists()
        rule.onNodeWithContentDescription("Retry b.log").performClick()
        assertEquals(listOf(second), retried)
        rule.onNodeWithContentDescription("Retry a.log").assertDoesNotExist()
    }
}
