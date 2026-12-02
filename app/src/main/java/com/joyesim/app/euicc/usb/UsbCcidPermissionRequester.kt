package com.joyesim.app.euicc.usb

import android.content.Context

/**
 * Lifecycle holder for the USB CCID permission flow. The full CCID transaction layer is supplied
 * by the lpac-jni integration; this class keeps the host bridge safe when no reader is attached.
 */
class UsbCcidPermissionRequester(private val context: Context) : AutoCloseable {
    override fun close() = Unit
}
