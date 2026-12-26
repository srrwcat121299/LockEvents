package app.lockevents

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZoneOffset

class EventsTest {
    private val zone = ZoneId.of("Asia/Ho_Chi_Minh")
    private fun at(text: String) = LocalDateTime.parse(text).atZone(zone).toInstant().toEpochMilli()
    private fun event(title: String, start: String, end: String, allDay: Boolean = false) =
        Event(1, title, at(start), at(end), allDay, 0)

    private val now = at("2026-12-19T10:00") // a Saturday

    @Test fun `takes the next four, however far away, without finished ones`() {
        val events = listOf(
            event("far", "2027-11-01T09:00", "2027-11-01T10:00"),
            event("over", "2026-12-19T08:00", "2026-12-19T10:00"),
            event("running", "2026-12-19T09:30", "2026-12-19T10:30"),
            event("today", "2026-12-19T14:00", "2026-12-19T15:00"),
            event("fifth", "2027-12-01T09:00", "2027-12-01T10:00"),
            event("next month", "2027-01-15T19:30", "2027-01-15T20:00"),
        )
        assertEquals(listOf("running", "today", "next month", "far"), upcoming(events, now).map { it.title })
    }

    @Test fun `same event in two calendars counts once, a repeat on another day does not`() {
        val a = event("Giáng sinh", "2026-12-25T00:00", "2026-12-26T00:00", true)
        val later = event("Giáng sinh", "2026-12-26T00:00", "2026-12-27T00:00", true)
        assertEquals(2, upcoming(listOf(a, a.copy(id = 2, title = "giáng sinh "), later), now).size)
    }

    private fun day(title: String, date: String, holiday: Boolean = false) =
        event(title, "${date}T00:00", "${date}T23:59", true).copy(holiday = holiday)
    private val holidays = listOf(
        day("h1", "2026-12-24", true), day("h2", "2026-12-25", true), day("h3", "2026-12-31", true), day("h4", "2027-01-01", true),
    )
    private fun shown(own: List<Event>) = upcoming(holidays + own, now).map { it.title }

    @Test fun `far own events leave the lines to nearer holidays but keep one`() =
        assertEquals(listOf("h1", "h2", "h3", "july"), shown(listOf(day("july", "2027-07-16"), day("nov", "2027-11-19"))))

    @Test fun `the three lines of the rear screen keep the next own event too`() =
        assertEquals(listOf("h1", "h2", "july"), upcoming(upcoming(holidays + day("july", "2027-07-16"), now), now, 3).map { it.title })

    @Test fun `own events of the next 30 days come before nearer holidays`() =
        assertEquals(listOf("h1", "a", "b", "c"), shown(listOf(day("a", "2026-12-28"), day("b", "2027-01-05"), day("c", "2027-01-10"), day("far", "2027-07-16"))))

    @Test fun `four near own events take every line`() =
        assertEquals(listOf("a", "b", "c", "d"), shown(listOf(day("a", "2026-12-28"), day("b", "2027-01-05"), day("c", "2027-01-10"), day("d", "2027-01-11"), day("e", "2027-01-12"))))

    @Test fun `only holidays, or only own events, still fill the list`() {
        assertEquals(listOf("h1", "h2", "h3", "h4"), shown(emptyList()))
        assertEquals(listOf("x", "y"), upcoming(listOf(day("y", "2027-11-19"), day("x", "2027-07-16")), now).map { it.title })
    }

    @Test fun `all-day event keeps its date in any zone`() {
        val utc = LocalDateTime.parse("2026-12-25T00:00").toInstant(ZoneOffset.UTC).toEpochMilli()
        assertEquals(at("2026-12-25T00:00"), localMidnight(utc, zone))
        val ny = ZoneId.of("America/New_York")
        assertEquals(LocalDateTime.parse("2026-12-25T00:00").atZone(ny).toInstant().toEpochMilli(), localMidnight(utc, ny))
    }

    @Test fun `badge shows the day of the event, or today once it runs`() {
        assertEquals("T2" to "21", dayBadge(event("", "2026-12-21T09:00", "2026-12-21T10:00"), now, zone))
        assertEquals("T6" to "01", dayBadge(day("", "2027-01-01"), now, zone))
        assertEquals("T7" to "19", dayBadge(event("", "2026-12-18T00:00", "2026-12-21T00:00", true), now, zone))
    }

    @Test fun labels() {
        fun day(e: Event) = dayLabel(e, now, zone)
        assertEquals("Hôm nay", day(event("", "2026-12-19T14:00", "2026-12-19T15:00")))
        assertEquals("Ngày mai", day(event("", "2026-12-20T00:00", "2026-12-21T00:00", true)))
        assertEquals("T2 21/12", day(event("", "2026-12-21T09:00", "2026-12-21T10:00")))
        assertEquals("T6 16/07/27", day(event("", "2027-07-16T00:00", "2027-07-17T00:00", true)))
        assertEquals("Đang diễn ra", day(event("", "2026-12-19T09:00", "2026-12-19T11:00")))
        assertEquals("Hôm nay", day(event("", "2026-12-18T00:00", "2026-12-21T00:00", true)))
        assertEquals("đến E", timeLabel(event("", "2026-12-19T09:00", "2026-12-19T11:00"), now) { "E" })
        assertEquals("", timeLabel(event("", "2026-12-25T00:00", "2026-12-26T00:00", true), now) { "E" })
    }

    @Test fun `refreshes at the next start, end or midnight`() {
        assertEquals(at("2026-12-20T00:00"), nextRefresh(emptyList(), now, zone))
        assertEquals(at("2026-12-19T14:00"), nextRefresh(listOf(event("", "2026-12-19T14:00", "2026-12-19T15:00")), now, zone))
        assertEquals(at("2026-12-19T11:00"), nextRefresh(listOf(event("", "2026-12-19T09:00", "2026-12-19T11:00")), now, zone))
    }

    @Test fun `counts the days from 2 to 30, by date and not by hours`() {
        fun days(start: String) = countdown(event("e", start, "2028-01-01T00:00"), now, zone)
        assertEquals(null, days("2026-12-19T14:00"))
        assertEquals(null, days("2026-12-20T23:00"))
        assertEquals("còn 2 ngày", days("2026-12-21T00:00"))
        assertEquals("còn 30 ngày", days("2027-01-18T23:00"))
        assertEquals(null, days("2027-01-19T00:00"))
    }
}
