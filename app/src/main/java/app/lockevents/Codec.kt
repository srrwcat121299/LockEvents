package app.lockevents

import android.bluetooth.BluetoothCodecStatus
import android.bluetooth.BluetoothDevice
import android.content.Context
import android.content.Intent

/**
 * The codec that headphones play with. Android tells it on request to system apps only, but sends this to every app that may use
 * Bluetooth when a codec is chosen or changed. Hidden in the SDK.
 */
const val CODEC_CHANGED = "android.bluetooth.a2dp.profile.action.CODEC_CONFIG_CHANGED"

/**
 * From the text of a BluetoothCodecConfig, "{codecName:LDAC,mCodecType:4,...": the numbers of the types above LDAC differ from
 * maker to maker, the phone itself knows its names.
 */
fun codecName(config: String): String? =
    Regex("codecName:\\s*([^,}]+)").find(config)?.groupValues?.get(1)?.trim()
        ?.takeIf { it.isNotEmpty() && it != "null" && "UNKNOWN" !in it.uppercase() && "INVALID" !in it.uppercase() }

/** Kept for each device: when it comes back with the same codec, Android says nothing. */
object Codecs {
    private fun prefs(context: Context) = context.getSharedPreferences("codecs", Context.MODE_PRIVATE)

    fun of(context: Context, device: BluetoothDevice) = prefs(context).getString(device.address, null)

    fun changed(context: Context, intent: Intent) {
        val device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java) ?: return
        val config = intent.getParcelableExtra(BluetoothCodecStatus.EXTRA_CODEC_STATUS, BluetoothCodecStatus::class.java)?.codecConfig
        // An unknown name takes the old one away: better none than a wrong one.
        prefs(context).edit().putString(device.address, config?.let { codecName("$it") }).apply()
    }
}
