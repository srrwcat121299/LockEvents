package app.lockevents

import android.content.ComponentName
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.time.ZoneId

private val APPS_URI: Uri = Uri.parse("content://app.lockevents.rear/apps")

/** Xiaomi's rear screen app, and adb for testing: event titles and app names are no business of other apps. */
private val READERS = setOf("com.xiaomi.subscreencenter", "com.android.shell")

/** The card has room for this many events: ROWS in rear/card.py. */
private const val ROWS = 10

/** Feeds the rear screen card that rear/card.py builds. The card asks again every minute while it is lit. */
class RearProvider : ContentProvider() {
    override fun onCreate() = true

    override fun query(uri: Uri, columns: Array<out String>?, where: String?, args: Array<out String>?, order: String?): Cursor {
        if (callingPackage !in READERS) throw SecurityException("Not for $callingPackage")
        val context = requireContext()
        return when (uri.lastPathSegment) {
            "events" -> events(context)
            "apps" -> MatrixCursor(arrayOf("icon")).apply { RearListener.apps.forEach { addRow(arrayOf(it)) } }
            else -> throw IllegalArgumentException("$uri")
        }.apply { setNotificationUri(context.contentResolver, uri) }
    }

    private fun events(context: Context): MatrixCursor {
        val cursor = MatrixCursor(arrayOf("day", "date", "color", "title", "when_text"))
        fun message(text: Int) = cursor.apply { addRow(arrayOf("", "", "#FFFFFF", context.getString(text), "")) }
        if (!canReadCalendar(context)) return message(R.string.need_permission)
        if (calendarBlockedNow(context)) return message(R.string.blocked_title)
        val now = System.currentTimeMillis()
        val events = upcoming(readUpcoming(context, now), now, ROWS)
        if (events.isEmpty()) return message(R.string.none)
        for (row in Refresh.rows(context, events, now)) {
            val (day, date) = dayBadge(row.event, now, ZoneId.systemDefault())
            val color = "#%06X".format(row.event.color and 0xFFFFFF)
            cursor.addRow(arrayOf(day, date, color, row.event.title, row.whenText))
        }
        return cursor
    }

    override fun getType(uri: Uri): String? = null
    override fun insert(uri: Uri, values: ContentValues?): Uri? = null
    override fun update(uri: Uri, values: ContentValues?, where: String?, args: Array<out String>?) = 0
    override fun delete(uri: Uri, where: String?, args: Array<out String>?) = 0
}

/** Knows which apps have a notification. It looks at nothing but the app and the time. */
class RearListener : NotificationListenerService() {
    override fun onListenerConnected() = update()
    override fun onListenerDisconnected() = show(emptyList())
    override fun onNotificationRemoved(sbn: StatusBarNotification) = update()

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        // Downloads and players post many times a minute: those change nothing here.
        if (sbn.isClearable && apps.firstOrNull()?.substringBefore(',') != sbn.packageName) update()
    }

    private fun update() {
        val posted = try { activeNotifications } catch (e: SecurityException) { null } ?: return // not connected (any more)
        show(
            posted.filter { it.isClearable }.sortedByDescending { it.postTime }.map { it.packageName }.distinct()
                .mapNotNull { packageManager.getLaunchIntentForPackage(it)?.component } // parts of the system have no icon
                .map { "${it.packageName},${it.className}" },
        )
    }

    private fun show(new: List<String>) {
        if (new == apps) return
        apps = new
        contentResolver.notifyChange(APPS_URI, null)
    }

    companion object {
        /** "package,activity" of each app, newest notification first: how the card names an icon. */
        @Volatile var apps = emptyList<String>()
            private set

        fun component(context: Context) = ComponentName(context, RearListener::class.java)
    }
}
