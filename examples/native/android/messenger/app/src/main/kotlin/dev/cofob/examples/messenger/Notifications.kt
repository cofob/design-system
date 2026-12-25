package dev.cofob.examples.messenger

import android.Manifest
import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import dev.cofob.examples.messenger.data.Chat
import dev.cofob.examples.messenger.data.ChatKind
import dev.cofob.examples.messenger.data.Message

private const val CHANNEL_ID = "messages"

/** @property visible a screen of the app is open, so no notification is necessary. */
class Notifications(private val app: Application) {
    var visible = false
    private val manager = app.getSystemService(NotificationManager::class.java)

    init {
        manager.createNotificationChannel(NotificationChannel(CHANNEL_ID, "Messages", NotificationManager.IMPORTANCE_HIGH))
    }

    val allowed: Boolean
        get() = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    fun show(chat: Chat, message: Message) {
        if (visible || !allowed) return
        val open = Intent(Intent.ACTION_VIEW, linkTo(chat.id, message.id), app, MainActivity::class.java)
        val text = if (chat.kind == ChatKind.Group) "${authorName(chat, message)}: ${summarize(message)}" else summarize(message)
        val notification = NotificationCompat.Builder(app, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(chat.title)
            .setContentText(text)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(app, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            .build()
        // A new message of the chat replaces the old one.
        manager.notify(chat.id, 0, notification)
    }

    fun cancel(chat: String) = manager.cancel(chat, 0)
}
