package dev.cofob.examples.messenger.conversation

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.MediaRecorder
import android.os.Build
import android.os.SystemClock
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import dev.cofob.design.CfVoiceRecorder
import dev.cofob.design.CfVoiceRecorderStatus
import dev.cofob.examples.messenger.data.Voice
import dev.cofob.examples.messenger.shorten
import dev.cofob.examples.messenger.store.FileStore
import kotlinx.coroutines.delay
import java.io.File
import java.io.IOException
import kotlin.math.roundToInt
import kotlin.math.sqrt
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.DurationUnit

/** A recording into a file of the app. */
private class Recording(context: Context, private val files: FileStore) {
    val levels = mutableStateListOf<Float>()
    var status by mutableStateOf(CfVoiceRecorderStatus.Waiting)
        private set
    var duration by mutableStateOf(Duration.ZERO)
        private set
    private val file: File = files.create("m4a")
    private val recorder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        MediaRecorder(context)
    } else {
        @Suppress("DEPRECATION")
        MediaRecorder()
    }

    /** Records until the caller cancels it. */
    suspend fun run(allowed: Boolean) {
        if (!allowed || !start()) {
            status = CfVoiceRecorderStatus.Unavailable
            return
        }
        status = CfVoiceRecorderStatus.Recording
        val start = SystemClock.elapsedRealtime()
        while (true) {
            delay(100.milliseconds)
            // A quiet voice is visible too.
            levels += sqrt(recorder.maxAmplitude / 32767f)
            duration = (SystemClock.elapsedRealtime() - start).milliseconds
        }
    }

    private fun start(): Boolean = try {
        recorder.setAudioSource(MediaRecorder.AudioSource.MIC)
        recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
        recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
        recorder.setAudioSamplingRate(44_100)
        recorder.setAudioEncodingBitRate(64_000)
        recorder.setOutputFile(file)
        recorder.prepare()
        recorder.start()
        true
    } catch (_: IOException) {
        false
    } catch (_: RuntimeException) {
        // No microphone, or another app uses it.
        false
    }

    /** Null if nothing was recorded. */
    fun finish(): Voice? = try {
        recorder.stop()
        Voice(files.source(file), duration.toDouble(DurationUnit.SECONDS).roundToInt().coerceAtLeast(1), shorten(levels))
    } catch (_: RuntimeException) {
        file.delete()
        null
    }

    fun release(keep: Boolean) {
        recorder.release()
        if (!keep) file.delete()
    }
}

@Composable
fun Recorder(files: FileStore, onCancel: () -> Unit, onSend: (Voice) -> Unit) {
    val context = LocalContext.current
    val recording = remember { Recording(context, files) }
    var allowed by remember {
        val known = context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        mutableStateOf(if (known) true else null)
    }
    val request = rememberLauncherForActivityResult(RequestPermission()) { allowed = it }
    LaunchedEffect(allowed) { allowed?.let { recording.run(it) } ?: request.launch(Manifest.permission.RECORD_AUDIO) }
    var sent by remember { mutableStateOf(false) }
    DisposableEffect(recording) { onDispose { recording.release(keep = sent) } }
    CfVoiceRecorder(
        recording.status,
        recording.duration,
        recording.levels,
        onSend = {
            val voice = recording.finish()
            sent = voice != null
            if (voice == null) onCancel() else onSend(voice)
        },
        onCancel = onCancel,
    )
}
