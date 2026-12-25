package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfButton
import dev.cofob.design.CfVoiceRecorder
import dev.cofob.design.CfVoiceRecorderLabels
import dev.cofob.design.CfVoiceRecorderStatus
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlin.random.Random
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlinx.coroutines.delay

@Composable
fun VoiceRecorderExample() {
    var recording by remember { mutableStateOf(false) }
    if (recording) {
        var levels by remember { mutableStateOf(emptyList<Float>()) }
        // The gallery does not use the microphone.
        LaunchedEffect(Unit) {
            while (true) {
                delay(100)
                levels = levels + Random.nextFloat()
            }
        }
        CfVoiceRecorder(
            if (levels.isEmpty()) CfVoiceRecorderStatus.Waiting else CfVoiceRecorderStatus.Recording,
            duration = 100.milliseconds * levels.size,
            levels = levels,
            onSend = { recording = false },
            onCancel = { recording = false },
        )
    } else {
        CfButton({ recording = true }) { Text("Record") }
    }
}

@Composable
fun VoiceRecorderLabelsExample() {
    var recording by remember { mutableStateOf(false) }
    if (recording) {
        CfVoiceRecorder(
            CfVoiceRecorderStatus.Unavailable,
            duration = Duration.ZERO,
            levels = emptyList(),
            onSend = {},
            onCancel = { recording = false },
            labels = CfVoiceRecorderLabels(
                recorder = "Sprachnachricht",
                waiting = "Warten auf das Mikrofon",
                cancel = "Abbrechen",
                send = "Senden",
                unavailable = "Das Mikrofon ist nicht verfügbar.",
            ),
        )
    } else {
        CfButton({ recording = true }) { Text("Aufnehmen") }
    }
}

val VoiceRecorderPage = Page(
    "VoiceRecorder",
    listOf(
        Example("Basic") { VoiceRecorderExample() },
        Example("Translated") { VoiceRecorderLabelsExample() },
    ),
)
