package app.lockevents

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Process
import android.provider.CalendarContract.Attendees
import android.provider.CalendarContract.Events
import android.provider.CalendarContract.Instances
import java.time.ZoneId

/** Google's public holiday calendars, e.g. vi.vietnamese#holiday@group.v.calendar.google.com */
private const val HOLIDAY_OWNER = "#holiday@"

private const val DAY = 24 * 60 * 60 * 1000L

fun canReadCalendar(context: Context) =
    context.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED

/**
 * HyperOS can grant the calendar "only while using the app". The permission then still reads as granted, but in
 * the background the calendar silently answers with no events.
 */
fun calendarBlockedNow(context: Context) = context.getSystemService(AppOpsManager::class.java)
    .unsafeCheckOpNoThrow(AppOpsManager.OPSTR_READ_CALENDAR, Process.myUid(), context.packageName) != AppOpsManager.MODE_ALLOWED

fun calendarOnlyWhileInUse(context: Context) = context.getSystemService(AppOpsManager::class.java)
    .unsafeCheckOpRawNoThrow(AppOpsManager.OPSTR_READ_CALENDAR, Process.myUid(), context.packageName) == AppOpsManager.MODE_FOREGROUND

/** Events of the coming year from every calendar ticked as visible, without cancelled and declined ones. */
fun readUpcoming(context: Context, now: Long): List<Event> {
    val zone = ZoneId.systemDefault()
    val uri = Instances.CONTENT_URI.buildUpon()
        .appendPath((now - DAY).toString()) // all-day events are kept in UTC, so look a day back
        .appendPath((now + 366 * DAY).toString())
        .build()
    val columns = arrayOf(
        Instances.EVENT_ID, Instances.TITLE, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.DISPLAY_COLOR,
        Instances.OWNER_ACCOUNT,
    )
    val where = "${Instances.VISIBLE}=1" +
        " AND IFNULL(${Instances.STATUS},-1)<>${Events.STATUS_CANCELED}" +
        " AND IFNULL(${Instances.SELF_ATTENDEE_STATUS},-1)<>${Attendees.ATTENDEE_STATUS_DECLINED}"
    val events = mutableListOf<Event>()
    context.contentResolver.query(uri, columns, where, null, null)?.use { c ->
        while (c.moveToNext()) {
            val allDay = c.getInt(4) == 1
            fun time(column: Int) = c.getLong(column).let { if (allDay) localMidnight(it, zone) else it }
            events += Event(
                id = c.getLong(0),
                title = c.getString(1)?.takeIf { it.isNotBlank() } ?: "(Không có tiêu đề)",
                start = time(2),
                // an event without duration stays up for the minute it happens in
                end = maxOf(time(3), time(2) + 60_000),
                allDay = allDay,
                color = c.getInt(5) or 0xFF000000.toInt(),
                holiday = c.getString(6).orEmpty().contains(HOLIDAY_OWNER),
            )
        }
    }
    return upcoming(events, now)
}
