package dev.cofob.examples.admin.store

import android.content.Context
import androidx.core.content.edit
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.examples.admin.data.NotificationKind
import dev.cofob.examples.admin.data.Region
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import java.time.ZoneId

val locales = mapOf(
    "en-US" to "English (United States)",
    "en-GB" to "English (United Kingdom)",
    "de-DE" to "German",
    "fr-FR" to "French",
    "pl-PL" to "Polish",
    "sv-SE" to "Swedish",
    "ja-JP" to "Japanese",
)

/** Columns of the services table that people can hide. */
enum class ServiceColumn { Type, Region, Requests, Traffic, Latency, Deployed }

/**
 * @property systemStyle controls of Material instead of the look of the web.
 * @property delay milliseconds that each request takes.
 * @property failing all requests fail.
 */
@Serializable
data class Settings(
    val systemStyle: Boolean = false,
    val colorMode: CfColorMode = CfColorMode.System,
    val density: CfDensity = CfDensity.Comfortable,
    val locale: String = "en-GB",
    val timeZone: String = ZoneId.systemDefault().id,
    val singleKeyShortcuts: Boolean = true,
    val serviceColumns: Set<ServiceColumn> = ServiceColumn.entries.toSet() - ServiceColumn.Latency,
    val notifications: Set<NotificationKind> = NotificationKind.entries.toSet(),
    val delay: Int = 400,
    val failing: Boolean = false,
)

/** Keeps the settings on the device. */
class SettingsStorage(context: Context) {
    private val preferences = context.getSharedPreferences("settings", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }

    fun load(): Settings = try {
        preferences.getString(KEY, null)?.let { json.decodeFromString<Settings>(it) } ?: Settings()
    } catch (_: SerializationException) {
        // Settings of another version.
        Settings()
    }

    fun save(settings: Settings) = preferences.edit { putString(KEY, json.encodeToString(settings)) }

    private companion object {
        const val KEY = "settings"
    }
}
