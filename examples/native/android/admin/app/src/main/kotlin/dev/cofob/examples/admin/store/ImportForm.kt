package dev.cofob.examples.admin.store

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import dev.cofob.design.CfFile
import dev.cofob.design.CfFileState
import dev.cofob.examples.admin.server.ApiError
import kotlinx.coroutines.launch

private const val DEFAULT_SIZE = 2_400_000L
private val endings = listOf(".zst", ".zip", ".sql")

/** Files for an import. The uploads continue after the person closes the drawer. */
class ImportForm(private val store: Store) {
    var serviceId by mutableStateOf<String?>(null)
    var files by mutableStateOf(emptyList<CfFile>())
        private set
    var error by mutableStateOf<String?>(null)
        private set
    private val states = mutableStateMapOf<CfFile, CfFileState>()

    val started: Boolean get() = files.any { it in states }
    val waiting: List<CfFile> get() = files.filter { it !in states }
    val uploading: Boolean get() = files.any { file -> states[file]?.let { it.error == null && it.progress != 1f } == true }

    fun state(file: CfFile): CfFileState? = states[file]

    /** The file picker of Android does not know all the types, so the names decide. */
    fun choose(chosen: List<CfFile>) {
        val (good, bad) = chosen.partition { file -> endings.any { file.name.endsWith(it, ignoreCase = true) } }
        files = good
        error = bad.firstOrNull()?.let { "${it.name} does not end with zst, zip, or sql." }
    }

    fun upload(file: CfFile) {
        val serviceId = serviceId ?: return
        states[file] = CfFileState(0f)
        store.scope.launch {
            try {
                store.importBackup(serviceId, file.size ?: DEFAULT_SIZE) { states[file] = CfFileState(it) }
            } catch (failure: ApiError) {
                states[file] = CfFileState(error = failure.message)
            }
        }
    }

    /** Failed files stay, so that the person can try again later. */
    fun removeComplete() {
        files = files.filter { states[it]?.progress != 1f }
        error = null
    }
}
