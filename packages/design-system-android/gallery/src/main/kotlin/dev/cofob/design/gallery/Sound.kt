package dev.cofob.design.gallery

import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.sin

/** A quiet tone of two seconds. It is written at run time, so that the repository has no media. */
@Composable
fun tone(): Uri {
    val context = LocalContext.current
    return remember { Uri.fromFile(File(context.cacheDir, "tone.wav").apply { writeBytes(wave()) }) }
}

private fun wave(): ByteArray {
    val rate = 8000
    val samples = 2 * rate
    val data = ByteBuffer.allocate(44 + 2 * samples).order(ByteOrder.LITTLE_ENDIAN)
    data.put("RIFF".toByteArray()).putInt(36 + 2 * samples).put("WAVEfmt ".toByteArray())
    data.putInt(16).putShort(1).putShort(1).putInt(rate).putInt(2 * rate).putShort(2).putShort(16)
    data.put("data".toByteArray()).putInt(2 * samples)
    repeat(samples) { data.putShort((2000 * sin(2 * PI * 220 * it / rate)).toInt().toShort()) }
    return data.array()
}
