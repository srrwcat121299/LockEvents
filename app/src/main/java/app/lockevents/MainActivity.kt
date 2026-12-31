package app.lockevents

import android.Manifest
import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.Switch
import android.widget.TextView
import kotlin.concurrent.thread

class MainActivity : Activity() {
    private fun hasPermissions() =
        canReadCalendar(this) && getSystemService(NotificationManager::class.java).areNotificationsEnabled()

    private fun hasRearAccess() = getSystemService(NotificationManager::class.java)
        .isNotificationListenerAccessGranted(RearListener.component(this))

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.main)
        findViewById<Switch>(R.id.toggle).apply {
            isChecked = Refresh.isOn(this@MainActivity)
            setOnCheckedChangeListener { _, on ->
                Refresh.setOn(this@MainActivity, on)
                update()
            }
        }
        findViewById<Button>(R.id.grant).setOnClickListener { askPermissions() }
        findViewById<Button>(R.id.app_settings).setOnClickListener { openSettings() }
        findViewById<Button>(R.id.notification_settings).setOnClickListener { openNotificationSettings() }
        findViewById<Button>(R.id.rear_access).setOnClickListener {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }
        findViewById<Button>(R.id.bluetooth).setOnClickListener {
            requestPermissions(arrayOf(Manifest.permission.BLUETOOTH_CONNECT), 2)
        }
        findViewById<Switch>(R.id.deliveries).apply {
            isChecked = RearListener.readsDeliveries(this@MainActivity)
            setOnCheckedChangeListener { _, on ->
                RearListener.setReadsDeliveries(this@MainActivity, on)
                if (on && !hasRearAccess()) startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            }
        }
        if (savedInstanceState == null && !canReadCalendar(this)) askPermissions()
    }

    override fun onResume() {
        super.onResume()
        update()
    }

    /** Android itself asks for notifications when the first one is posted (target SDK below 33). */
    private fun askPermissions() =
        if (canReadCalendar(this)) openNotificationSettings()
        else requestPermissions(arrayOf(Manifest.permission.READ_CALENDAR), 1)

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        // Refused for good: Android shows no dialog any more, only the settings page can grant it.
        val blocked = permissions.any {
            checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED && !shouldShowRequestPermissionRationale(it)
        }
        if (results.isNotEmpty() && blocked) openSettings()
        update()
    }

    private fun openNotificationSettings() =
        startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))

    private fun openSettings() =
        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null)))

    private fun update() {
        val ready = hasPermissions()
        findViewById<View>(R.id.grant).visibility = if (ready) View.GONE else View.VISIBLE
        findViewById<View>(R.id.calendar_warning).visibility =
            if (ready && calendarOnlyWhileInUse(this)) View.VISIBLE else View.GONE
        findViewById<View>(R.id.rear_access).visibility = if (hasRearAccess()) View.GONE else View.VISIBLE
        findViewById<View>(R.id.bluetooth).visibility = if (canUseBluetooth(this)) View.GONE else View.VISIBLE
        val preview = findViewById<TextView>(R.id.preview)
        if (!ready) preview.setText(R.string.need_permission)
        thread {
            Refresh.run(applicationContext, repost = true)
            if (!ready) return@thread
            val now = System.currentTimeMillis()
            val text = Refresh.rows(this, readUpcoming(this, now), now)
                .joinToString("\n") { "${it.whenText}  ·  ${it.event.title}" }
            runOnUiThread { preview.text = text.ifEmpty { getString(R.string.none) } }
        }
    }
}
