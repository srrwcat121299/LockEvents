package app.lockevents

import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit

/** [start] and [end] are real instants in the phone's zone, for all-day events too (see [localMidnight]). */
data class Event(
    val id: Long,
    val title: String,
    val start: Long,
    val end: Long,
    val allDay: Boolean,
    val color: Int,
    val holiday: Boolean = false,
)

/** The calendar stores all-day events as midnight UTC of their date; here they must start at local midnight. */
fun localMidnight(utcMidnight: Long, zone: ZoneId): Long =
    Instant.ofEpochMilli(utcMidnight).atZone(ZoneOffset.UTC).toLocalDate().atStartOfDay(zone).toInstant().toEpochMilli()

private const val NEAR = 30 * 24 * 60 * 60 * 1000L

/**
 * Up to [limit] events that are not over, by date. The user's own events of the next 30 days come before holidays;
 * with none that near, one line is still kept for their next one. The nearest of everything else fills the rest.
 * The same event in two calendars counts once.
 */
fun upcoming(events: List<Event>, now: Long, limit: Int = 4): List<Event> {
    val current = events.filter { it.end > now }
        .sortedWith(compareBy({ it.start }, { !it.allDay }, { it.holiday }, { it.title }))
        .distinctBy { Triple(it.title.trim().lowercase(), it.start, it.allDay) }
    val own = current.filterNot { it.holiday }
    val kept = own.filter { it.start <= now + NEAR }.ifEmpty { own.take(1) }.take(limit)
    val chosen = kept + (current - kept.toSet()).take(limit - kept.size)
    return current.filter { it in chosen }
}

/** When the shown text goes stale: an event starts or ends, or the day changes. */
fun nextRefresh(shown: List<Event>, now: Long, zone: ZoneId): Long {
    val midnight = Instant.ofEpochMilli(now).atZone(zone).toLocalDate().plusDays(1)
        .atStartOfDay(zone).toInstant().toEpochMilli()
    return (shown.flatMap { listOf(it.start, it.end) } + midnight).filter { it > now }.min()
}

private val DAYS = arrayOf("T2", "T3", "T4", "T5", "T6", "T7", "CN")
private val DAY_MONTH = DateTimeFormatter.ofPattern("dd/MM")
private val DAY_MONTH_YEAR = DateTimeFormatter.ofPattern("dd/MM/yy")

fun dayLabel(event: Event, now: Long, zone: ZoneId): String {
    val today = Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
    val day = Instant.ofEpochMilli(event.start).atZone(zone).toLocalDate()
    return when {
        event.start <= now && !event.allDay -> "Đang diễn ra"
        day <= today -> "Hôm nay"
        ChronoUnit.DAYS.between(today, day) == 1L -> "Ngày mai"
        else -> "${DAYS[day.dayOfWeek.value - 1]} ${(if (day.year == today.year) DAY_MONTH else DAY_MONTH_YEAR).format(day)}"
    }
}

/** "T5" and "24", as on a calendar page; today for an event that began earlier. */
fun dayBadge(event: Event, now: Long, zone: ZoneId): Pair<String, String> {
    val day = Instant.ofEpochMilli(maxOf(event.start, now)).atZone(zone).toLocalDate()
    return DAYS[day.dayOfWeek.value - 1] to "%02d".format(day.dayOfMonth)
}

/** Empty for all-day events; "đến 15:00" while an event is running. */
/** "còn 5 ngày" for 2 to 30 days ahead; null when [dayLabel] says it better. */
fun countdown(event: Event, now: Long, zone: ZoneId): String? {
    val today = Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
    val days = ChronoUnit.DAYS.between(today, Instant.ofEpochMilli(event.start).atZone(zone).toLocalDate())
    return if (days in 2..30) "còn $days ngày" else null
}

fun timeLabel(event: Event, now: Long, format: (Long) -> String): String = when {
    event.allDay -> ""
    event.start <= now -> "đến ${format(event.end)}"
    else -> format(event.start)
}
