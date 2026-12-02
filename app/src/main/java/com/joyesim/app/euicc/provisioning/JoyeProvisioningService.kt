package com.joyesim.app.euicc.provisioning

import android.app.Service
import android.content.Intent
import android.os.IBinder

/** Foreground-service shell reserved for the lpac provisioning worker. */
class JoyeProvisioningService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        stopSelfResult(startId)
        return START_NOT_STICKY
    }

    companion object {
        const val ACTION_STATUS_EVENT = "com.joyesim.app.PROVISIONING_STATUS"
        const val EXTRA_EVENT_JSON = "event_json"
    }
}
