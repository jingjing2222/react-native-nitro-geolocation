package com.margelo.nitro.nitrogeolocation

import com.margelo.nitro.core.Callback

abstract class NitroGeolocationCallbacks : HybridNitroGeolocationSpec() {
    abstract fun requestPermission(success: (status: PermissionStatus) -> Unit, error: ((error: LocationError) -> Unit)?): Unit
    final override fun requestPermission(success: Callback<(status: PermissionStatus) -> Unit>, error: Callback<(error: LocationError) -> Unit>?): Unit =
        requestPermission(success.asListener(), error?.asListener())

    abstract fun watchProviderStatus(success: (status: LocationProviderStatus) -> Unit): String
    final override fun watchProviderStatus(success: Callback<(status: LocationProviderStatus) -> Unit>): String =
        watchProviderStatus(success.asListener())

    abstract fun requestLocationSettings(success: (result: LocationSettingsResult) -> Unit, options: LocationSettingsOptions, error: ((error: LocationError) -> Unit)?): Unit
    final override fun requestLocationSettings(success: Callback<(result: LocationSettingsResult) -> Unit>, options: LocationSettingsOptions, error: Callback<(error: LocationError) -> Unit>?): Unit =
        requestLocationSettings(success.asListener(), options, error?.asListener())

    abstract fun requestTemporaryFullAccuracy(purposeKey: String, success: (authorization: AccuracyAuthorization) -> Unit, error: ((error: LocationError) -> Unit)?): Unit
    final override fun requestTemporaryFullAccuracy(purposeKey: String, success: Callback<(authorization: AccuracyAuthorization) -> Unit>, error: Callback<(error: LocationError) -> Unit>?): Unit =
        requestTemporaryFullAccuracy(purposeKey, success.asListener(), error?.asListener())

    abstract fun getCurrentPosition(success: (position: GeolocationResponse) -> Unit, options: LocationRequestOptions, error: ((error: LocationError) -> Unit)?): Unit
    final override fun getCurrentPosition(success: Callback<(position: GeolocationResponse) -> Unit>, options: LocationRequestOptions, error: Callback<(error: LocationError) -> Unit>?): Unit =
        getCurrentPosition(success.asListener(), options, error?.asListener())

    abstract fun getCurrentPositionCancellable(requestId: String, success: (position: GeolocationResponse) -> Unit, options: LocationRequestOptions, error: ((error: LocationError) -> Unit)?): Unit
    final override fun getCurrentPositionCancellable(requestId: String, success: Callback<(position: GeolocationResponse) -> Unit>, options: LocationRequestOptions, error: Callback<(error: LocationError) -> Unit>?): Unit =
        getCurrentPositionCancellable(requestId, success.asListener(), options, error?.asListener())

    abstract fun getLastKnownPosition(success: (position: GeolocationResponse) -> Unit, options: LocationRequestOptions, error: ((error: LocationError) -> Unit)?): Unit
    final override fun getLastKnownPosition(success: Callback<(position: GeolocationResponse) -> Unit>, options: LocationRequestOptions, error: Callback<(error: LocationError) -> Unit>?): Unit =
        getLastKnownPosition(success.asListener(), options, error?.asListener())

    abstract fun geocode(address: String, success: (locations: Array<GeocodedLocation>) -> Unit, error: ((error: LocationError) -> Unit)?): Unit
    final override fun geocode(address: String, success: Callback<(locations: Array<GeocodedLocation>) -> Unit>, error: Callback<(error: LocationError) -> Unit>?): Unit =
        geocode(address, success.asListener(), error?.asListener())

    abstract fun reverseGeocode(coords: GeocodingCoordinates, success: (addresses: Array<ReverseGeocodedAddress>) -> Unit, error: ((error: LocationError) -> Unit)?): Unit
    final override fun reverseGeocode(coords: GeocodingCoordinates, success: Callback<(addresses: Array<ReverseGeocodedAddress>) -> Unit>, error: Callback<(error: LocationError) -> Unit>?): Unit =
        reverseGeocode(coords, success.asListener(), error?.asListener())

    abstract fun getHeading(success: (heading: Heading) -> Unit, error: ((error: LocationError) -> Unit)?): Unit
    final override fun getHeading(success: Callback<(heading: Heading) -> Unit>, error: Callback<(error: LocationError) -> Unit>?): Unit =
        getHeading(success.asListener(), error?.asListener())

    abstract fun watchHeading(success: (heading: Heading) -> Unit, options: HeadingOptions, error: ((error: LocationError) -> Unit)?): String
    final override fun watchHeading(success: Callback<(heading: Heading) -> Unit>, options: HeadingOptions, error: Callback<(error: LocationError) -> Unit>?): String =
        watchHeading(success.asListener(), options, error?.asListener())

    abstract fun watchPosition(success: (position: GeolocationResponse) -> Unit, options: LocationRequestOptions, error: ((error: LocationError) -> Unit)?): String
    final override fun watchPosition(success: Callback<(position: GeolocationResponse) -> Unit>, options: LocationRequestOptions, error: Callback<(error: LocationError) -> Unit>?): String =
        watchPosition(success.asListener(), options, error?.asListener())
}
