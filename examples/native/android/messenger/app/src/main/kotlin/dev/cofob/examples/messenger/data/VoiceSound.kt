package dev.cofob.examples.messenger.data

import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.roundToInt
import kotlin.math.sin

/** Start of the source of a voice message without a file. */
const val VOICE_PREFIX = "voice:"

private const val RATE = 8000

/** A voice message of the first data. [createVoiceSound] makes its sound from the levels when the message is played. */
fun createVoice(seed: Int, seconds: Int): Voice {
    val random = SeededRandom(seed)
    val waveform = List(48) {
        val word = if (sin(it * 0.55 + seed) > -0.55) 1.0 else 0.12
        ((word * (0.35 + random.next() * 0.65) * 100).roundToInt() / 100f)
    }
    return Voice("$VOICE_PREFIX$seed-$seconds", seconds, waveform)
}

/** A WAV file with a humming voice. */
fun createVoiceSound(voice: Voice): ByteArray {
    val length = voice.seconds * RATE
    val data = ByteBuffer.allocate(44 + length).order(ByteOrder.LITTLE_ENDIAN)
    data.put("RIFF".toByteArray()).putInt(36 + length).put("WAVEfmt ".toByteArray())
    data.putInt(16).putShort(1).putShort(1).putInt(RATE).putInt(RATE).putShort(1).putShort(8)
    data.put("data".toByteArray()).putInt(length)
    var phase = 0.0
    for (index in 0 until length) {
        val position = index.toDouble() / length * (voice.waveform.size - 1)
        val left = voice.waveform[position.toInt()]
        val right = voice.waveform[ceil(position).toInt()]
        val level = left + (right - left) * (position % 1)
        phase += 2 * PI * (130 + 30 * sin(index / 2600.0)) / RATE
        val sound = sin(phase) + 0.5 * sin(2 * phase) + 0.25 * sin(3 * phase)
        data.put((128 + (sound * level * 45).roundToInt()).toByte())
    }
    return data.array()
}
