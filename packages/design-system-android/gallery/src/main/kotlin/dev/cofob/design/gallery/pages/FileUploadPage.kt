package dev.cofob.design.gallery.pages

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.graphics.createBitmap
import androidx.core.net.toUri
import dev.cofob.design.CfFile
import dev.cofob.design.CfFileState
import dev.cofob.design.CfFileUpload
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.io.File

private fun file(name: String, size: Long, type: String) = CfFile("content://gallery/$name".toUri(), name, size, type)

@Composable
fun FileUploadExample() {
    var files by remember { mutableStateOf(emptyList<CfFile>()) }
    CfFileUpload(files, { files = it }, label = "Attachment")
}

@Composable
fun FileUploadLimitsExample() {
    var files by remember { mutableStateOf(emptyList<CfFile>()) }
    CfFileUpload(
        files,
        { files = it },
        label = "Photos",
        accept = listOf("image/*", "application/pdf"),
        multiple = true,
        maxFiles = 3,
        maxSize = 5_000_000,
        hint = "Up to 3 images or PDF files, 5 MB each.",
    )
}

private val recordings by lazy {
    listOf(
        file("interview.mp3", 8_400_000, "audio/mpeg"),
        file("notes.txt", 2_100, "text/plain"),
        file("video.mp4", 48_000_000, "video/mp4"),
    )
}

@Composable
fun FileUploadStatesExample() {
    var files by remember { mutableStateOf(recordings) }
    var states by remember {
        mutableStateOf(
            mapOf(
                recordings[0] to CfFileState(progress = 0.6f),
                recordings[1] to CfFileState(progress = 1f),
                recordings[2] to CfFileState(error = "The connection was lost."),
            ),
        )
    }
    CfFileUpload(
        files,
        { files = it },
        label = "Recordings",
        multiple = true,
        fileState = { states[it] },
        onRetry = { states = states + (it to CfFileState(progress = 0.1f)) },
    )
}

/** A blue image in the cache of the app. */
private fun sampleImage(context: Context): CfFile {
    val target = File(context.cacheDir, "logo.png")
    val bitmap = createBitmap(80, 80).apply { eraseColor(0xFF0EA5E9.toInt()) }
    target.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    return CfFile(Uri.fromFile(target), "logo.png", target.length(), "image/png")
}

@Composable
fun FileUploadThumbnailsExample() {
    val context = LocalContext.current
    var files by remember { mutableStateOf(listOf(sampleImage(context))) }
    CfFileUpload(
        files,
        { files = it },
        label = "Images",
        accept = listOf("image/*"),
        multiple = true,
        thumbnails = true,
        prompt = "Choose images",
    )
}

@Composable
fun FileUploadRequiredExample() {
    var files by remember { mutableStateOf(emptyList<CfFile>()) }
    CfFileUpload(
        files,
        { files = it },
        label = "Data",
        accept = listOf("text/csv", "text/comma-separated-values"),
        required = true,
        prompt = "Choose a CSV file",
        removeLabel = { "Delete ${it.name}" },
    )
}

@Composable
fun FileUploadErrorExample() {
    var files by remember { mutableStateOf(emptyList<CfFile>()) }
    val error = if (files.isEmpty()) "Choose a scan of your passport." else null
    CfFileUpload(files, { files = it }, label = "Passport", error = error)
}

@Composable
fun FileUploadDisabledExample() {
    CfFileUpload(emptyList(), {}, label = "Backup", hint = "Uploads are off during maintenance.", enabled = false)
}

val FileUploadPage = Page(
    "FileUpload",
    listOf(
        Example("Basic") { FileUploadExample() },
        Example("Several files with limits") { FileUploadLimitsExample() },
        Example("Upload states") { FileUploadStatesExample() },
        Example("Thumbnails") { FileUploadThumbnailsExample() },
        Example("Required") { FileUploadRequiredExample() },
        Example("With an error") { FileUploadErrorExample() },
        Example("Disabled") { FileUploadDisabledExample() },
    ),
    control = true,
    loadsImages = true,
)
