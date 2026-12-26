package app.lockevents

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Person
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.os.Bundle
import android.provider.CalendarContract
import android.text.format.DateFormat
import android.util.TypedValue
import android.widget.RemoteViews
import java.time.ZoneId
import java.util.Date
import kotlin.concurrent.thread

private const val CHANNEL = "upcoming"
const val NOTIFICATION_ID = 1
private const val JOB_ID = 1
private const val EXTRA_TEXT = "app.lockevents.text"

class Row(val event: Event, day: String, time: String, countdown: String?) {
    private val date = "$day $time".trim()
    /** Short, for the lock screen. [line] has the room for the exact date. */
    val whenText = countdown ?: date
    val line = "$date ${event.title}"
}

object Refresh {
    private fun prefs(context: Context) = context.getSharedPreferences("settings", Context.MODE_PRIVATE)
    fun isOn(context: Context) = prefs(context).getBoolean("on", true)
    fun setOn(context: Context, on: Boolean) = prefs(context).edit().putBoolean("on", on).apply()

    /**
     * Reads the calendar, updates the notification, and plans the next update. Not for the main thread.
     * [repost] sends it even when unchanged: HyperOS applies changed lock screen settings only to a new post.
     */
    @Synchronized
    fun run(context: Context, repost: Boolean = false) {
        val notifications = context.getSystemService(NotificationManager::class.java)
        val alarms = context.getSystemService(AlarmManager::class.java)
        if (!isOn(context) || !canReadCalendar(context)) {
            PinService.hide(context)
            alarms.cancel(refreshIntent(context))
            context.getSystemService(JobScheduler::class.java).cancel(JOB_ID)
            return
        }
        if (calendarBlockedNow(context)) {
            // Old events would soon show the wrong day, and none would look like an empty calendar: say what is wrong.
            showBlocked(context, notifications)
            return watchCalendar(context)
        }
        val now = System.currentTimeMillis()
        val events = readUpcoming(context, now)
        show(context, notifications, events, now, repost)
        alarms.setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP, nextRefresh(events, now, ZoneId.systemDefault()), refreshIntent(context),
        )
        watchCalendar(context)
    }

    private fun watchCalendar(context: Context) {
        val trigger = JobInfo.TriggerContentUri(
            CalendarContract.CONTENT_URI, JobInfo.TriggerContentUri.FLAG_NOTIFY_FOR_DESCENDANTS,
        )
        val job = JobInfo.Builder(JOB_ID, ComponentName(context, CalendarJob::class.java))
            .addTriggerContentUri(trigger)
            .setTriggerContentUpdateDelay(1_000)
            .setTriggerContentMaxDelay(10_000)
            .build()
        context.getSystemService(JobScheduler::class.java).schedule(job)
    }

    private fun refreshIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
        context, 0, Intent(context, RefreshReceiver::class.java), PendingIntent.FLAG_IMMUTABLE,
    )

    private fun show(context: Context, notifications: NotificationManager, events: List<Event>, now: Long, repost: Boolean) {
        if (events.isEmpty()) return PinService.hide(context)
        val rows = rows(context, events, now)
        // A calendar sync touches the database all day long: leave an unchanged notification alone.
        val text = rows.joinToString("\n") { "${it.event.id} ${it.event.color} ${it.whenText} ${it.event.title}" }
        val shown = notifications.activeNotifications.find { it.id == NOTIFICATION_ID }
        if (!repost && shown?.notification?.extras?.getString(EXTRA_TEXT) == text) return

        val calendarToday = CalendarContract.CONTENT_URI.buildUpon().appendPath("time").appendPath(now.toString()).build()
        // What the lock screen shows while the phone hides notification content. Only here may the collapsed form be
        // custom: the fold rule below looks at the notification itself, not at its public version. It has no style, so
        // it is drawn bare, without the app icon.
        val onLockScreen = builder(context, notifications, text)
            .setContentTitle(rows[0].line)
            .setCustomContentView(listView(context, rows))
            .build()
        val notification = builder(context, notifications, text)
            .setPublicVersion(onLockScreen)
            // No custom views of its own: HyperOS folds a notification that has a collapsed one into "unimportant", off
            // the lock screen, and Android accepts none in a conversation.
            .setContentTitle(rows[0].line)
            .setContentText(rows.drop(1).joinToString("  •  ") { it.line })
            .setShortcutId(conversation(context))
            .setStyle(conversationStyle(context, rows, now))
            .setContentIntent(activity(context, 0, Intent(Intent.ACTION_VIEW, calendarToday)))
            .build()
        PinService.show(context, notification)
    }

    /**
     * Chats are in a section above all other notifications, so a chat would cover the events. As a "conversation" they
     * are in that section too, where the newest is first. Android asks for a long-lived shortcut and MessagingStyle.
     */
    private fun conversation(context: Context): String {
        val shortcuts = context.getSystemService(ShortcutManager::class.java)
        // Only once: Android limits how often an app in the background may publish.
        if (shortcuts.dynamicShortcuts.none { it.id == CHANNEL }) shortcuts.pushDynamicShortcut(
            ShortcutInfo.Builder(context, CHANNEL)
                .setShortLabel(context.getString(R.string.app_name))
                .setIcon(Icon.createWithResource(context, R.mipmap.ic_launcher))
                .setIntent(Intent(Intent.ACTION_MAIN, null, context, MainActivity::class.java))
                .setPerson(person(context))
                .setLongLived(true)
                .build(),
        )
        return CHANNEL
    }

    private fun person(context: Context) = Person.Builder().setName(context.getString(R.string.app_name)).setKey(CHANNEL).build()

    private fun conversationStyle(context: Context, rows: List<Row>, now: Long) =
        Notification.MessagingStyle(person(context)).addMessage(rows.joinToString("\n") { it.line }, now, person(context))

    private fun showBlocked(context: Context, notifications: NotificationManager) {
        val notification = builder(context, notifications, "blocked")
            .setContentTitle(context.getString(R.string.blocked_title))
            .setContentText(context.getString(R.string.blocked_text))
            .setContentIntent(activity(context, 0, Intent(context, MainActivity::class.java)))
            .build()
        PinService.show(context, notification)
    }

    private fun builder(context: Context, notifications: NotificationManager, text: String): Notification.Builder {
        notifications.createNotificationChannel(
            // Not LOW: the lock screen may hide "silent" channels. The sound is removed instead.
            NotificationChannel(CHANNEL, context.getString(R.string.channel), NotificationManager.IMPORTANCE_DEFAULT).apply {
                setSound(null, null)
                enableVibration(false)
                setShowBadge(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            },
        )
        return Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_event)
            .setDeleteIntent(refreshIntent(context)) // Android 14+ lets "ongoing" be swiped away: put it back
            .setCategory(Notification.CATEGORY_EVENT)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOngoing(true)
            // Otherwise Android may hold back the notification of a new service for about ten seconds.
            .setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
            // Android sorts by this time, newest first, see PinService. A millisecond ago, because a time equal to the
            // notification's own creation counts as "not set", and then an update keeps its old place.
            .setWhen(System.currentTimeMillis() - 1)
            .setOnlyAlertOnce(true)
            // HyperOS raises the channel to "high", so each post would pop up as a banner. A group that leaves alerts to
            // its (absent) summary never does.
            .setGroup(CHANNEL)
            .setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY)
            .setShowWhen(false)
            .addExtras(Bundle().apply { putString(EXTRA_TEXT, text) })
    }

    fun rows(context: Context, events: List<Event>, now: Long): List<Row> {
        val zone = ZoneId.systemDefault()
        val clock = DateFormat.getTimeFormat(context)
        return events.map {
            Row(it, dayLabel(it, now, zone), timeLabel(it, now) { t -> clock.format(Date(t)) }, countdown(it, now, zone))
        }
    }

    /**
     * HyperOS draws this bare and adds only part of the side margins. It cuts it off at about 130dp (measured on the phone), so
     * the rows share the height that the text leaves: 8dp go to the outer padding and 1dp to the dividers.
     */
    private fun listView(context: Context, rows: List<Row>): RemoteViews {
        val views = RemoteViews(context.packageName, R.layout.notification_list)
        views.removeAllViews(R.id.events)
        val metrics = context.resources.displayMetrics
        val dp = metrics.density
        val line = 1.4f * TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 14f, metrics) // the title's 14sp, as a line
        val space = ((121 * dp / rows.size - line) / 2).coerceIn(0f, 8 * dp).toInt()
        views.setViewPadding(R.id.events, (11 * dp).toInt(), (4 * dp).toInt(), (11 * dp).toInt(), (4 * dp).toInt())
        rows.forEachIndexed { i, row ->
            val view = RemoteViews(context.packageName, R.layout.notification_row)
            view.setViewPadding(R.id.event, 0, space, 0, space)
            view.setTextViewText(R.id.when_text, row.whenText)
            view.setTextViewText(R.id.title, row.event.title)
            view.setInt(R.id.dot, "setColorFilter", row.event.color)
            view.setOnClickPendingIntent(R.id.event, openEvent(context, i + 1, row.event))
            views.addView(R.id.events, view)
        }
        return views
    }

    private fun openEvent(context: Context, requestCode: Int, event: Event): PendingIntent {
        val intent = Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, event.id))
        // For all-day events the calendar app works the date out itself: our local times are not the stored ones.
        if (!event.allDay) intent
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, event.start)
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, event.end)
        return activity(context, requestCode, intent)
    }

    private fun activity(context: Context, requestCode: Int, intent: Intent): PendingIntent = PendingIntent.getActivity(
        context, requestCode, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
}

class RefreshReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val result = goAsync()
        thread { try { Refresh.run(context) } finally { result.finish() } }
    }
}

class CalendarJob : JobService() {
    override fun onStartJob(params: JobParameters): Boolean {
        // Scheduling the same job id again (inside run) ends this job and catches changes made meanwhile.
        thread { try { Refresh.run(this) } finally { jobFinished(params, false) } }
        return true
    }

    override fun onStopJob(params: JobParameters) = false
}
