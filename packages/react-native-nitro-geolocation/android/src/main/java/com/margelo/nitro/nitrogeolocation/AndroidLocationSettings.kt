package com.margelo.nitro.nitrogeolocation

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.IntentSender
import android.location.LocationManager as AndroidLocationManager
import android.os.Build
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.ResolvableApiException
import com.google.android.gms.location.LocationRequest as GmsLocationRequest
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.LocationSettingsRequest
import com.google.android.gms.location.Priority
import java.util.concurrent.atomic.AtomicBoolean

private const val LOCATION_SETTINGS_REQUEST_CODE = 8948

internal class AndroidLocationSettings(
    private val reactContext: HostApplicationContext,
    locationManager: AndroidLocationManager,
    private val createLocationError: (LocationErrorCode, String) -> LocationError
) : AndroidProviderStatusReader(reactContext, locationManager) {
    private data class ParsedSettingsOptions(
        val androidAccuracy: AndroidAccuracyResolution,
        val intervalMillis: Long,
        val fastestIntervalMillis: Long,
        val distanceFilterMeters: Float,
        val alwaysShow: Boolean,
        val needBle: Boolean
    ) {
        companion object {
            private const val DEFAULT_INTERVAL_MS = 5_000.0
            private const val DEFAULT_FASTEST_INTERVAL_MS = 1_000.0
            private const val DEFAULT_DISTANCE_FILTER_METERS = 0.0

            fun parse(options: LocationSettingsOptions?): ParsedSettingsOptions {
                return ParsedSettingsOptions(
                    androidAccuracy = resolveAndroidAccuracy(
                        options?.accuracy,
                        enableHighAccuracy = true
                    ),
                    intervalMillis = coercePositiveMillis(
                        options?.interval,
                        DEFAULT_INTERVAL_MS
                    ),
                    fastestIntervalMillis = coercePositiveMillis(
                        options?.fastestInterval,
                        DEFAULT_FASTEST_INTERVAL_MS
                    ),
                    distanceFilterMeters = (options?.distanceFilter
                        ?: DEFAULT_DISTANCE_FILTER_METERS)
                        .coerceAtLeast(0.0)
                        .toFloat(),
                    alwaysShow = options?.alwaysShow ?: true,
                    needBle = options?.needBle ?: false
                )
            }

            private fun coercePositiveMillis(value: Double?, defaultValue: Double): Long {
                val nextValue = value ?: defaultValue
                return when {
                    nextValue.isNaN() || nextValue <= 0.0 -> defaultValue.toLong()
                    nextValue.isInfinite() || nextValue >= Long.MAX_VALUE.toDouble() -> Long.MAX_VALUE
                    else -> nextValue.toLong()
                }
            }
        }
    }

    private data class PendingLocationSettingsRequest(
        val success: (LocationSettingsResult) -> Unit,
        val error: ((LocationError) -> Unit)?,
        val options: ParsedSettingsOptions
    )

    private val locationSettingsRequestGate =
        LocationSettingsRequestGate<PendingLocationSettingsRequest>()
    private val disposed = AtomicBoolean(false)

    private val activityEventListener = object : HostActivityListener() {
        override fun onActivityResult(
            activity: Activity,
            requestCode: Int,
            resultCode: Int,
            data: Intent?
        ) {
            if (requestCode != LOCATION_SETTINGS_REQUEST_CODE) return

            val pendingRequest =
                locationSettingsRequestGate.consumeResolutionResult() ?: return

            if (resultCode == Activity.RESULT_OK) {
                checkLocationSettings(pendingRequest, shouldShowResolution = false)
                return
            }

            completeRequest(pendingRequest, LocationSettingsOutcome.CANCELLED)
        }
    }

    init {
        reactContext.addActivityEventListener(activityEventListener)
    }

    fun dispose() {
        if (disposed.compareAndSet(false, true)) {
            reactContext.removeActivityEventListener(activityEventListener)
        }
    }

    fun requestLocationSettings(
        success: (LocationSettingsResult) -> Unit,
        error: ((LocationError) -> Unit)?,
        options: LocationSettingsOptions?
    ) {
        val pendingRequest = PendingLocationSettingsRequest(
            success = success,
            error = error,
            options = ParsedSettingsOptions.parse(options)
        )

        if (!locationSettingsRequestGate.tryBegin(pendingRequest)) {
            error?.invoke(createLocationError(
                INTERNAL_ERROR,
                "A location settings request is already in progress."
            ))
            return
        }

        val playServicesAvailable = runLocationSettingsOperation(
            onFailure = { exception ->
                rejectRequest(
                    pendingRequest,
                    "Failed to inspect Google Play Services: ${exception.message ?: exception.javaClass.simpleName}"
                )
            }
        ) {
            isGooglePlayServicesAvailable()
        } ?: return

        if (!playServicesAvailable) {
            completeRequest(pendingRequest, LocationSettingsOutcome.UNAVAILABLE)
            return
        }

        checkLocationSettings(pendingRequest, shouldShowResolution = true)
    }

    private fun checkLocationSettings(
        pendingRequest: PendingLocationSettingsRequest,
        shouldShowResolution: Boolean
    ) {
        try {
            val settingsClient = LocationServices.getSettingsClient(reactContext)
            settingsClient
                .checkLocationSettings(buildLocationSettingsRequest(pendingRequest.options))
                .addOnSuccessListener {
                    completeRequest(pendingRequest, LocationSettingsOutcome.SATISFIED)
                }
                .addOnFailureListener { exception ->
                    handleLocationSettingsFailure(
                        pendingRequest = pendingRequest,
                        shouldShowResolution = shouldShowResolution,
                        failureKind = classifyLocationSettingsFailure(exception),
                        exception = exception
                    )
                }
                .addOnCanceledListener {
                    handleLocationSettingsFailure(
                        pendingRequest = pendingRequest,
                        shouldShowResolution = shouldShowResolution,
                        failureKind = LocationSettingsFailureKind.CANCELLED
                    )
                }
        } catch (exception: Exception) {
            rejectRequest(
                pendingRequest,
                "Failed to start the location settings check: ${exception.message ?: exception.javaClass.simpleName}"
            )
        }
    }

    private fun handleLocationSettingsFailure(
        pendingRequest: PendingLocationSettingsRequest,
        shouldShowResolution: Boolean,
        failureKind: LocationSettingsFailureKind,
        exception: Exception? = null
    ) {
        val activity = reactContext.currentActivity
        when (selectLocationSettingsFailureAction(
            shouldShowResolution = shouldShowResolution,
            failureKind = failureKind,
            hasActivity = activity != null
        )) {
            LocationSettingsFailureAction.SHOW_RESOLUTION -> {
                showResolutionDialog(
                    exception as ResolvableApiException,
                    activity!!,
                    pendingRequest
                )
            }
            LocationSettingsFailureAction.COMPLETE_ACTIVITY_MISSING -> {
                completeRequest(
                    pendingRequest,
                    LocationSettingsOutcome.ACTIVITYMISSING
                )
            }
            LocationSettingsFailureAction.COMPLETE_UNAVAILABLE -> {
                completeRequest(
                    pendingRequest,
                    LocationSettingsOutcome.UNAVAILABLE
                )
            }
            LocationSettingsFailureAction.REJECT_REQUEST -> {
                val message = if (failureKind == LocationSettingsFailureKind.CANCELLED) {
                    "The location settings check was cancelled before it completed."
                } else {
                    "Failed to check location settings: ${exception?.message ?: exception?.javaClass?.simpleName ?: "unknown error"}"
                }
                rejectRequest(pendingRequest, message)
            }
        }
    }

    private fun showResolutionDialog(
        exception: ResolvableApiException,
        activity: Activity,
        pendingRequest: PendingLocationSettingsRequest
    ) {
        if (!locationSettingsRequestGate.beginAwaitingResolution(pendingRequest)) return

        try {
            startHostResolution(exception, activity, LOCATION_SETTINGS_REQUEST_CODE, activityEventListener)
        } catch (_: IntentSender.SendIntentException) {
            completeRequest(pendingRequest, LocationSettingsOutcome.UNAVAILABLE)
        }
    }

    private fun completeRequest(
        pendingRequest: PendingLocationSettingsRequest,
        outcome: LocationSettingsOutcome
    ) {
        if (!locationSettingsRequestGate.beginCompleting(pendingRequest)) return

        getProviderStatus(
            success = { providerStatus ->
                if (!locationSettingsRequestGate.finish(pendingRequest)) {
                    return@getProviderStatus
                }

                pendingRequest.success(LocationSettingsResult(
                    outcome = outcome,
                    providerStatus = providerStatus
                ))
            },
            failure = { exception ->
                rejectRequest(
                    pendingRequest,
                    "Failed to read location provider status: ${exception.message ?: exception.javaClass.simpleName}"
                )
            }
        )
    }

    private fun rejectRequest(
        pendingRequest: PendingLocationSettingsRequest,
        message: String
    ) {
        if (!locationSettingsRequestGate.finish(pendingRequest)) return

        pendingRequest.error?.invoke(createLocationError(INTERNAL_ERROR, message))
    }

    private fun buildLocationSettingsRequest(
        options: ParsedSettingsOptions
    ): LocationSettingsRequest {
        val priority = when (options.androidAccuracy.mode) {
            AndroidAccuracyMode.HIGH -> Priority.PRIORITY_HIGH_ACCURACY
            AndroidAccuracyMode.BALANCED -> Priority.PRIORITY_BALANCED_POWER_ACCURACY
            AndroidAccuracyMode.LOW -> Priority.PRIORITY_LOW_POWER
            AndroidAccuracyMode.PASSIVE -> Priority.PRIORITY_PASSIVE
        }

        val request = GmsLocationRequest
            .Builder(priority, options.intervalMillis)
            .setMinUpdateIntervalMillis(options.fastestIntervalMillis)
            .setMinUpdateDistanceMeters(options.distanceFilterMeters)
            .build()

        return LocationSettingsRequest
            .Builder()
            .addLocationRequest(request)
            .setAlwaysShow(options.alwaysShow)
            .setNeedBle(options.needBle)
            .build()
    }

    private companion object {
        private val INTERNAL_ERROR = LocationErrorCode.INTERNALERROR
        private val SETTINGS_NOT_SATISFIED = LocationErrorCode.SETTINGSNOTSATISFIED
    }
}
