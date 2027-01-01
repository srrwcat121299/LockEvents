package app.lockevents

import android.Manifest
import android.app.Notification
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.TextView
import java.time.ZoneId

private val EVENTS_URI: Uri = Uri.parse("content://app.lockevents.rear/events")
private val APPS_URI: Uri = Uri.parse("content://app.lockevents.rear/apps")
private val DEVICES_URI: Uri = Uri.parse("content://app.lockevents.rear/devices")

/** Hidden in the SDK, but sent to every app that may use Bluetooth. */
private const val BATTERY_LEVEL_CHANGED = "android.bluetooth.device.action.BATTERY_LEVEL_CHANGED"

/** The card has room for this many Bluetooth devices: DEVICES in rear/card.py. */
private const val DEVICES = 2

/** Xiaomi's rear screen app, and adb for testing: event titles and app names are no business of other apps. */
private val READERS = setOf("com.xiaomi.subscreencenter", "com.android.shell")

/** The card has room for this many events: ROWS in rear/card.py. */
private const val ROWS = 10

/** And for this many orders on their way: ORDERS in rear/card.py. */
private const val ORDERS = 4

/** From "app" on they are for an order only, and empty in an event. The card mixes its glass from red, green and blue. */
private val EVENT_COLUMNS = arrayOf(
    "day", "date", "color", "title", "when_text", "app", "driver", "phone", "ride", "host", "arrives", "note", "more", "red", "green", "blue",
)

private fun MatrixCursor.add(vararg values: String) = addRow(values.toList() + List(EVENT_COLUMNS.size - values.size) { "" })

/** Feeds the rear screen card that rear/card.py builds. The card asks again every minute while it is lit. */
class RearProvider : ContentProvider() {
    override fun onCreate(): Boolean {
        val changes = IntentFilter(BATTERY_LEVEL_CHANGED).apply {
            addAction(CODEC_CHANGED)
            addAction(BluetoothDevice.ACTION_ACL_CONNECTED)
            addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED)
        }
        requireContext().registerReceiver(object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                if (intent.action == CODEC_CHANGED) Codecs.changed(context, intent)
                context.contentResolver.notifyChange(DEVICES_URI, null)
            }
        }, changes)
        return true
    }

    override fun query(uri: Uri, columns: Array<out String>?, where: String?, args: Array<out String>?, order: String?): Cursor {
        if (callingPackage !in READERS) throw SecurityException("Not for $callingPackage")
        val context = requireContext()
        return when (uri.lastPathSegment) {
            "events" -> events(context, deliveries(context))
            "apps" -> MatrixCursor(arrayOf("icon")).apply { RearListener.apps.forEach { addRow(arrayOf(it)) } }
            "devices" -> devices(context)
            else -> throw IllegalArgumentException("$uri")
        }.apply { setNotificationUri(context.contentResolver, uri) }
    }

    /** The orders on their way stand before the events, as rows of the same kind. A touch opens one on the card, with all that is known. */
    private fun deliveries(context: Context): MatrixCursor {
        val cursor = MatrixCursor(EVENT_COLUMNS)
        if (!RearListener.readsDeliveries(context)) return cursor
        val now = System.currentTimeMillis()
        for (order in deliveries(RearListener.posted, now).take(ORDERS)) {
            val app = DELIVERY_APPS.getValue(order.app)
            val (red, green, blue) = app.color.drop(1).chunked(2).map { "${it.toInt(16)}" }
            cursor.add(
                app.name, order.eta(now), app.color, order.line, order.status, app.name, order.driver.orEmpty(), order.phone.orEmpty(), order.ride,
                order.host.orEmpty(), order.arrives(now), order.title, order.more.orEmpty(), red, green, blue,
            )
        }
        return cursor
    }

    /** Adds the events to [cursor], as far as there is room. */
    private fun events(context: Context, cursor: MatrixCursor): MatrixCursor {
        fun message(text: Int) = cursor.apply { add("", "", "#FFFFFF", context.getString(text), "") }
        if (!canReadCalendar(context)) return message(R.string.need_permission)
        if (calendarBlockedNow(context)) return message(R.string.blocked_title)
        val now = System.currentTimeMillis()
        val events = upcoming(readUpcoming(context, now), now, ROWS - cursor.count)
        if (events.isEmpty()) return message(R.string.none)
        for (row in Refresh.rows(context, events, now)) {
            val (day, date) = dayBadge(row.event, now, ZoneId.systemDefault())
            val color = "#%06X".format(row.event.color and 0xFFFFFF)
            cursor.add(day, date, color, row.event.title, row.whenText)
        }
        return cursor
    }

    /**
     * The connected devices that tell their battery, the emptiest first. [icon]: a picture in the card, or none and then the
     * text has an emoji. [low]: 1 headphones, 2 something else, 0 not low. [codec]: of headphones, empty when not known.
     */
    private fun devices(context: Context): MatrixCursor {
        val cursor = MatrixCursor(arrayOf("icon", "text", "color", "low", "codec"))
        if (!canUseBluetooth(context)) return cursor
        val bonded = try {
            context.getSystemService(BluetoothManager::class.java).adapter?.bondedDevices
        } catch (e: SecurityException) { null }.orEmpty()
        bonded.filter { it.hidden("isConnected") == true }
            .map { it to (it.hidden("getBatteryLevel") as? Int ?: -1) }
            .filter { (_, level) -> level in 0..100 } // -1: not told (yet)
            .sortedBy { (_, level) -> level }.take(DEVICES)
            .forEach { (device, level) ->
                val icon = deviceIcon(device.bluetoothClass)
                val low = if (level > 20) 0 else if (icon == null) 1 else 2
                cursor.addRow(arrayOf(if (icon == null) "buds" else "", "${icon.orEmpty()} $level%".trim(), if (low > 0) "#FFB04D" else "#FFFFFF", "$low", if (icon == null) Codecs.of(context, device).orEmpty() else ""))
            }
        return cursor
    }

    override fun getType(uri: Uri): String? = null
    override fun insert(uri: Uri, values: ContentValues?): Uri? = null
    override fun update(uri: Uri, values: ContentValues?, where: String?, args: Array<out String>?) = 0
    override fun delete(uri: Uri, where: String?, args: Array<out String>?) = 0
}

fun canUseBluetooth(context: Context) =
    context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

/** Android has these for the system only, though it lets other apps call them. Without them the card shows no device. */
private fun BluetoothDevice.hidden(method: String): Any? =
    try { BluetoothDevice::class.java.getMethod(method).invoke(this) } catch (e: ReflectiveOperationException) { null }

/** An emoji, or null for headphones: the card has its own picture of these. */
private fun deviceIcon(kind: BluetoothClass?) = when (kind?.deviceClass) {
    BluetoothClass.Device.AUDIO_VIDEO_LOUDSPEAKER, BluetoothClass.Device.AUDIO_VIDEO_PORTABLE_AUDIO,
    BluetoothClass.Device.AUDIO_VIDEO_HIFI_AUDIO -> "\uD83D\uDD0A" // a speaker
    BluetoothClass.Device.AUDIO_VIDEO_CAR_AUDIO -> "\uD83D\uDE97" // a car
    else -> when (kind?.majorDeviceClass) {
        BluetoothClass.Device.Major.AUDIO_VIDEO -> null
        BluetoothClass.Device.Major.WEARABLE -> "\u231A" // a watch
        BluetoothClass.Device.Major.PERIPHERAL -> "\uD83C\uDFAE" // a gamepad, keyboard or mouse
        else -> "\uD83D\uDD0B" // a battery
    }
}

/**
 * Knows which apps have a notification. Of these it looks at nothing but the app and the time. Only for [DELIVERY_APPS], and
 * only once the user has switched that on, it also reads the texts. They stay in memory.
 */
class RearListener : NotificationListenerService() {
    override fun onListenerConnected() {
        running = this
        update()
    }

    override fun onListenerDisconnected() {
        running = null
        show(emptyList())
        showPosted(emptyList())
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) = update()

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (deliveryApp(sbn) != null) return update() // those of an order on its way are not clearable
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
        showPosted(
            if (!readsDeliveries(this)) emptyList()
            else posted.mapNotNull { sbn ->
                deliveryApp(sbn)?.let { Posted(it, sbn.postTime, !sbn.isClearable, texts(sbn.notification)) }
            },
        )
    }

    /** In a debug build adb may pose as one of the apps, with its package as the tag: see rear/fake.py. */
    private fun deliveryApp(sbn: StatusBarNotification): String? {
        val debug = applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        val app = if (debug && sbn.packageName == "com.android.shell") sbn.tag else sbn.packageName
        return app?.takeIf { it in DELIVERY_APPS }
    }

    private fun texts(notification: Notification): List<String> {
        val extras = notification.extras
        val plain = listOf(
            Notification.EXTRA_TITLE, Notification.EXTRA_TITLE_BIG, Notification.EXTRA_TEXT, Notification.EXTRA_BIG_TEXT,
            Notification.EXTRA_SUB_TEXT, Notification.EXTRA_INFO_TEXT, "android.shortCriticalText", // Android 16
        ).mapNotNull { extras.getCharSequence(it)?.toString() } +
            extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES).orEmpty().map { "$it" }
        return plain + drawn(notification)
    }

    /** Grab draws its own layout, whose words are nowhere else: build it, unseen, and collect them. */
    @Suppress("DEPRECATION")
    private fun drawn(notification: Notification): List<String> =
        listOfNotNull(notification.bigContentView, notification.contentView).flatMap { views ->
            // Whatever is wrong in the layout of another app must not stop this one.
            try { words(views.apply(this, FrameLayout(this))) } catch (e: RuntimeException) { emptyList() }
        }

    private fun words(view: View): List<String> = when {
        view.visibility != View.VISIBLE -> emptyList()
        view is TextView -> listOf(view.text.toString())
        view is ViewGroup -> (0 until view.childCount).flatMap { words(view.getChildAt(it)) }
        else -> emptyList()
    }

    private fun showPosted(new: List<Posted>) {
        if (new.isEmpty() && posted.isEmpty()) return
        posted = new
        contentResolver.notifyChange(EVENTS_URI, null)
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

        /** The notifications of delivery apps. */
        @Volatile var posted = emptyList<Posted>()
            private set

        private var running: RearListener? = null

        private fun prefs(context: Context) = context.getSharedPreferences("settings", Context.MODE_PRIVATE)
        /** Off at first: who gave the access for the icons alone has not agreed to more. */
        fun readsDeliveries(context: Context) = prefs(context).getBoolean("deliveries", false)
        fun setReadsDeliveries(context: Context, on: Boolean) {
            prefs(context).edit().putBoolean("deliveries", on).apply()
            running?.update()
        }

        fun component(context: Context) = ComponentName(context, RearListener::class.java)
    }
}
