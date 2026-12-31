package app.lockevents

import java.text.Normalizer

/** [name] has room for about eight letters on the card. */
class DeliveryApp(val name: String, val color: String)

/** The only apps whose notifications are read, by package. */
val DELIVERY_APPS = mapOf(
    "com.grabtaxi.passenger" to DeliveryApp("Grab", "#00B14F"),
    "xyz.be.customer" to DeliveryApp("Be", "#FFC61A"),
    "com.deliverynow" to DeliveryApp("Shopee", "#EE4D2D"), // ShopeeFood
    "com.gsm.customer" to DeliveryApp("Xanh SM", "#12C2C4"),
    "com.ahamove.user" to DeliveryApp("Ahamove", "#FF8200"),
    "hk.easyvan.app.client" to DeliveryApp("Lalamove", "#F16622"),
)

/** A notification of one of these apps. [lines]: its texts, the title first. [ongoing]: it cannot be swiped away. */
class Posted(val app: String, val time: Long, val ongoing: Boolean, val lines: List<String>)

/** What is not in the notification is null: nothing here is a guess. [arrival] is an instant, or [clock] as the app wrote it. */
data class Delivery(
    val app: String,
    val status: String,
    val title: String,
    val driver: String? = null,
    val plate: String? = null,
    val host: String? = null,
    val arrival: Long? = null,
    val clock: String? = null,
    /** Another line of the notification that says something else, such as the restaurant. */
    val more: String? = null,
    /** "Honda Wave", or only "Xe máy". */
    val vehicle: String? = null,
    val phone: String? = null,
) {
    /** "12'" or "18:45"; empty when unknown or past. */
    fun eta(now: Long): String {
        if (arrival == null) return clock.orEmpty()
        val left = arrival - now
        return if (left <= 0) "" else "${(left + MINUTE - 1) / MINUTE}'"
    }

    /** The same in words. */
    fun arrives(now: Long): String {
        val eta = eta(now)
        return if (eta.isEmpty()) "" else if (arrival == null) "lúc $eta" else "còn ${eta.dropLast(1)} phút"
    }

    /** The plate first: a long name of a vehicle may be cut off. */
    val ride get() = listOfNotNull(plate, vehicle).joinToString(" · ")

    /** For the closed card, with room for one thing: the plate is what one looks for in the street. */
    val line get() = plate ?: driver ?: title
}

private const val MINUTE = 60_000L
/** A notification that stays until it is swiped away says nothing about now after this long. */
private const val STALE = 90 * MINUTE

private const val FINISHED = ""
private val I = setOf(RegexOption.IGNORE_CASE)
/** The first that fits a line counts, so what is more special stands higher. */
private val STATUSES = listOf(
    Regex("(đã|được|bị) h(uỷ|ủy)|cancell?ed", I) to FINISHED,
    // "Đã giao cho tài xế" is the restaurant's part only.
    Regex("đã (được )?giao(?! cho (tài xế|shipper|đối tác))|giao (hàng )?thành công|(?<!chưa )hoàn (thành|tất)|delivered|completed", I) to FINISHED,
    Regex("(đến|tới|tại) (quán|nhà hàng|cửa hàng)|(đang|chờ) lấy|picking up|at the (restaurant|store)", I) to "Đang lấy",
    Regex("đã (đến|tới)|has arrived", I) to "Đã đến",
    Regex("(đang|sắp) (đến|tới)|arriving", I) to "Đang đến",
    Regex("đang (được )?(giao|vận chuyển|trên đường|di chuyển)|đã lấy|on the way|delivering", I) to "Đang giao",
    Regex("đang (được )?(chuẩn bị|làm|nấu)|preparing", I) to "Đang làm",
    Regex("đang tìm|finding|looking for", I) to "Tìm tài xế",
    Regex("đã (được )?(nhận|xác nhận|đặt)|confirmed", I) to "Đã nhận",
)
private val ADVERT = Regex("%|giảm|ưu đãi|voucher|khuyến mãi|nhập mã|freeship|miễn phí|promo|discount", I)

private val MINUTES = Regex("(?<!\\d)(?:\\d{1,3}\\s*[-–]\\s*)?(\\d{1,3})\\s*(?:phút|mins?\\b|minutes?\\b)", I)
private val CLOCK = Regex("(?<![\\d:])(?:\\d{1,2}:\\d{2}\\s*[-–]\\s*)?((?:[01]?\\d|2[0-3]):[0-5]\\d)(?![\\d:])")
/** Not after a dash: that is the number of an order. */
private val PLATE = Regex("(?<![\\p{L}\\d-])\\d{2}\\s?-?\\s?[A-ZĐ][A-ZĐ\\d]?\\s?-?\\s?(?:\\d{3}\\.?\\d{2}|\\d{4})(?![\\p{L}\\d])")

private val MAKE = Regex(
    "(?<!\\p{L})(?i:honda|yamaha|suzuki|sym|piaggio|vespa|vinfast|dat ?bike|yadea|toyota|hyundai|kia|mazda|ford|mitsubishi|isuzu)(?!\\p{L})" +
        "(?: [\\p{Lu}\\d][\\p{L}\\d-]*){0,2}",
)
private val KIND = Regex("(?<!\\p{L})(xe (máy|điện|tải|van|bán tải|ba gác|đạp)( điện)?|ô tô|motorbike|motorcycle)(?!\\p{L})", I)

private fun vehicle(lines: List<String>): String? {
    val rest = lines.map { it.replace(PLATE, ";") } // the plate is no part of the name
    return (rest.firstNotNullOfOrNull { MAKE.find(it) } ?: rest.firstNotNullOfOrNull { KIND.find(it) })
        ?.value?.replaceFirstChar { it.uppercase() }
}

private val PHONE = Regex("(?<![\\d+])(?:\\+?84|0)(?:[ .-]?\\d){9}(?!\\d)")
/** A number may also be the customer's own, or a hotline: it has to stand alone or beside one of these words. */
private val CALL = Regex("tài xế|shipper|bác tài|driver|rider|gọi|liên hệ|sđt|số điện thoại|call|phone", I)
private val NOT_THEIRS = Regex("người nhận|khách|của bạn|hotline|tổng đài|cskh|hỗ trợ|giao (đến|tới|cho)|recipient|your phone|support", I)

private fun phone(lines: List<String>): String? = lines.firstNotNullOfOrNull { line ->
    PHONE.find(line)?.value?.takeIf { it == line || CALL.containsMatchIn(line) && !NOT_THEIRS.containsMatchIn(line) }
}?.let { "0" + it.filter(Char::isDigit).takeLast(9) }?.let { "${it.take(4)} ${it.substring(4, 7)} ${it.drop(7)}" }

// Inside a pattern (?i:) knows no Đ on the computer, though it does on the phone.
private const val NAME = "(\\p{Lu}\\p{L}*(?: \\p{Lu}\\p{L}*){0,4})(?!\\p{L})"
private val DRIVER = listOf(
    Regex("(?i:tài xế|shipper|bác tài|driver|rider)(?: (?i:của bạn|là|is))* ?:? ?$NAME"),
    Regex("$NAME (?i:là (?:tài xế|shipper)|is your (?:driver|rider))"),
)
private val HOST = listOf(
    Regex("(?i:chủ nhóm|trưởng nhóm|(?:[Đđ]ơn|nhóm)(?: hàng)?(?: nhóm)? của|group order (?:by|from)|host)(?: (?i:là|is))? ?:? ?$NAME"),
    Regex("$NAME (?i:(?:[Đđ]ã )?mời bạn|invited you)"),
)
/** Capitals that start a phrase, not a name. */
private val NOT_A_NAME = Regex("(đang|đã|sẽ|sắp|vừa|của|bạn|đơn|your|is|has|will|grab\\w*|be|shopee\\w*|xanh|ahamove|lalamove)( .*)?", I)

private fun List<Regex>.name(lines: List<String>) = lines.firstNotNullOfOrNull { line ->
    firstNotNullOfOrNull { find -> find.findAll(line).map { it.groupValues[1] }.firstOrNull { !NOT_A_NAME.matches(it) } }
}

private fun clean(lines: List<String>) = lines.flatMap { it.lines() }
    .map { Normalizer.normalize(it, Normalizer.Form.NFC).replace(Regex("[\\s\\u00A0]+"), " ").trim() }
    .filter { it.isNotEmpty() }.distinct()

/** Null when the notification is not about an order. The status is [FINISHED] when it is over. */
private fun read(posted: Posted): Delivery? {
    val lines = clean(posted.lines)
    if (!posted.ongoing && lines.any { ADVERT.containsMatchIn(it) }) return null
    // Line by line: a notification may also list the steps still to come.
    val status = lines.firstNotNullOfOrNull { line -> STATUSES.firstOrNull { it.first.containsMatchIn(line) }?.second } ?: return null
    val minutes = lines.firstNotNullOfOrNull { MINUTES.find(it) }?.groupValues?.get(1)?.toLong()
    return Delivery(
        posted.app, status, lines.first(), DRIVER.name(lines),
        lines.firstNotNullOfOrNull { PLATE.find(it) }?.value, HOST.name(lines),
        minutes?.let { posted.time + it * MINUTE },
        if (minutes == null) lines.firstNotNullOfOrNull { CLOCK.find(it) }?.groupValues?.get(1) else null,
        lines.drop(1).firstOrNull { line ->
            listOf(MINUTES, CLOCK, PLATE, PHONE, MAKE, KIND).none { it.containsMatchIn(line) } && DRIVER.name(listOf(line)) == null &&
                HOST.name(listOf(line)) == null && STATUSES.none { it.first.containsMatchIn(line) }
        },
        vehicle(lines), phone(lines),
    )
}

/**
 * At most one order for each app, always in the order of [DELIVERY_APPS]: the one that is open on the card must not change its
 * place at every news of another. The latest news of an app counts: "delivered" also ends what an older
 * notification says. Who started a group order may stand in another notification than the order itself.
 */
fun deliveries(posted: List<Posted>, now: Long): List<Delivery> =
    posted.filter { it.app in DELIVERY_APPS && (it.ongoing || it.time > now - STALE) }
        .sortedByDescending { it.time }.groupBy { it.app }.values
        .mapNotNull { ofApp ->
            val order = ofApp.firstNotNullOfOrNull(::read)?.takeIf { it.status != FINISHED } ?: return@mapNotNull null
            order.copy(host = order.host ?: ofApp.firstNotNullOfOrNull { HOST.name(clean(it.lines)) })
        }.sortedBy { DELIVERY_APPS.keys.indexOf(it.app) }
