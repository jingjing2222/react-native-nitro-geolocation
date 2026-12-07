package com.margelo.nitro.nitrogeolocation

import com.margelo.nitro.core.Callback

abstract class NitroGeolocationCompatCallbacks : HybridNitroGeolocationCompatSpec() {
    abstract fun requestAuthorization(success: (() -> Unit)?, error: ((error: CompatGeolocationError) -> Unit)?): Unit
    final override fun requestAuthorization(success: Callback<() -> Unit>?, error: Callback<(error: CompatGeolocationError) -> Unit>?): Unit =
        requestAuthorization(success?.asAction(), error?.asListener())

    abstract fun getCurrentPosition(success: (position: CompatGeolocationResponse) -> Unit, options: CompatGeolocationOptions, error: ((error: CompatGeolocationError) -> Unit)?): Unit
    final override fun getCurrentPosition(success: Callback<(position: CompatGeolocationResponse) -> Unit>, options: CompatGeolocationOptions, error: Callback<(error: CompatGeolocationError) -> Unit>?): Unit =
        getCurrentPosition(success.asListener(), options, error?.asListener())

    abstract fun getCurrentPositionWithMetadata(success: (position: CompatGeolocationResponseWithMetadataInternal) -> Unit, options: CompatGeolocationOptions, error: ((error: CompatGeolocationError) -> Unit)?): Unit
    final override fun getCurrentPositionWithMetadata(success: Callback<(position: CompatGeolocationResponseWithMetadataInternal) -> Unit>, options: CompatGeolocationOptions, error: Callback<(error: CompatGeolocationError) -> Unit>?): Unit =
        getCurrentPositionWithMetadata(success.asListener(), options, error?.asListener())

    abstract fun watchPosition(success: (position: CompatGeolocationResponse) -> Unit, options: CompatGeolocationOptions, error: ((error: CompatGeolocationError) -> Unit)?): Double
    final override fun watchPosition(success: Callback<(position: CompatGeolocationResponse) -> Unit>, options: CompatGeolocationOptions, error: Callback<(error: CompatGeolocationError) -> Unit>?): Double =
        watchPosition(success.asListener(), options, error?.asListener())

    abstract fun watchPositionWithMetadata(success: (position: CompatGeolocationResponseWithMetadataInternal) -> Unit, options: CompatGeolocationOptions, error: ((error: CompatGeolocationError) -> Unit)?): Double
    final override fun watchPositionWithMetadata(success: Callback<(position: CompatGeolocationResponseWithMetadataInternal) -> Unit>, options: CompatGeolocationOptions, error: Callback<(error: CompatGeolocationError) -> Unit>?): Double =
        watchPositionWithMetadata(success.asListener(), options, error?.asListener())
}
