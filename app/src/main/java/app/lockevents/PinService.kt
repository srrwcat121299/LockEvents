package app.lockevents

import android.app.Notification
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.hardware.display.DisplayManager
import android.os.IBinder
import android.view.Display
import kotlin.concurrent.thread

private const val EXTRA_NOTIFICATION = "notification"

/**
 * Keeps the events above other notifications. HyperOS reserves its fixed top places for apps that Xiaomi approved, and
 * sorts the rest by time, newest first. So this posts again whenever the screen goes on, which includes a new
 * notification lighting it up. Only a running service can hear that. Chats have their own section, which stays higher.
 *
 * While the phone is locked, its rear screen opens the newest notification over whatever it shows (music, the clock). It
 * ignores a post made while it is off or dimmed, unless it lights up within 10 seconds. So this waits while it is lit, and
 * does not post when the main screen goes off: the phone may be about to be laid face down.
 */
class PinService : Service() {
    private var lastStart = 0
    /** For the rear screen to go off or dim, which may be after the main one did. */
    private var waiting = false
    private val screen = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            waiting = rearScreenLit()
            refresh(repost = !waiting)
        }
    }
    private val rearScreen = object : DisplayManager.DisplayListener {
        override fun onDisplayChanged(displayId: Int) {
            if (!waiting || rearScreenLit()) return
            waiting = false
            refresh()
        }
        override fun onDisplayAdded(displayId: Int) {}
        override fun onDisplayRemoved(displayId: Int) {}
    }

    override fun onCreate() {
        registerReceiver(screen, IntentFilter(Intent.ACTION_SCREEN_ON))
        displays.registerDisplayListener(rearScreen, null)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        lastStart = startId
        val notification = intent?.getParcelableExtra(EXTRA_NOTIFICATION, Notification::class.java)
        if (notification != null) startForeground(NOTIFICATION_ID, notification)
        running = this
        if (hidden || notification == null) stopSelf(startId)
        // Restarted by the system after the process was killed: the events may be out of date.
        else if (flags and START_FLAG_REDELIVERY != 0) refresh()
        return START_REDELIVER_INTENT
    }

    /** The row spacing follows the font size. */
    override fun onConfigurationChanged(newConfig: Configuration) = refresh()

    private fun refresh(repost: Boolean = true) { thread { Refresh.run(applicationContext, repost) } }

    private val displays get() = getSystemService(DisplayManager::class.java)

    private fun rearScreenLit() = displays.displays
        .any { it.displayId != Display.DEFAULT_DISPLAY && it.state == Display.STATE_ON }

    override fun onDestroy() {
        unregisterReceiver(screen)
        displays.unregisterDisplayListener(rearScreen)
        running = null
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        @Volatile private var running: PinService? = null
        @Volatile private var hidden = false

        fun show(context: Context, notification: Notification) {
            hidden = false
            val notifications = context.getSystemService(NotificationManager::class.java)
            if (running != null) return notifications.notify(NOTIFICATION_ID, notification)
            try {
                context.startForegroundService(
                    Intent(context, PinService::class.java).putExtra(EXTRA_NOTIFICATION, notification),
                )
            } catch (e: IllegalStateException) { // not allowed to start now: better lower in the list than missing
                notifications.notify(NOTIFICATION_ID, notification)
            }
        }

        fun hide(context: Context) {
            hidden = true
            // With the start id a start that is still on its way is not cut off, which would crash the app; it sees
            // [hidden] and stops by itself.
            running?.let { it.stopSelf(it.lastStart) }
            context.getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
        }
    }
}
