package com.margelo.nitro.nitrogeolocation

import com.margelo.nitro.core.Callback

abstract class NitroBackgroundLocationCallbacks : HybridNitroBackgroundLocationSpec() {
    abstract fun addBackgroundEventListener(listener: (event: BackgroundEventEnvelope) -> Unit): String
    final override fun addBackgroundEventListener(listener: Callback<(event: BackgroundEventEnvelope) -> Unit>): String =
        addBackgroundEventListener(listener.asListener())

    abstract fun addBackgroundLocationListener(listener: (location: BackgroundLocation) -> Unit): String
    final override fun addBackgroundLocationListener(listener: Callback<(location: BackgroundLocation) -> Unit>): String =
        addBackgroundLocationListener(listener.asListener())

    abstract fun addBackgroundErrorListener(listener: (error: LocationError) -> Unit): String
    final override fun addBackgroundErrorListener(listener: Callback<(error: LocationError) -> Unit>): String =
        addBackgroundErrorListener(listener.asListener())
}
