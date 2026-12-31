package com.margelo.nitro.nitrogeobackground

import android.Manifest
import android.content.pm.PackageManager
import android.location.LocationManager as AndroidLocationManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.location.LocationServices
import java.util.concurrent.atomic.AtomicBoolean

private const val GOOGLE_LOCATION_ACCURACY_TIMEOUT_MS = 2_000L

internal open class AndroidProviderStatusReader(
    private val reactContext: HostApplicationContext,
    private val locationManager: AndroidLocationManager
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    fun hasServicesEnabled(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            locationManager.isLocationEnabled
        } else {
            isProviderEnabled(AndroidLocationManager.GPS_PROVIDER) ||
                isProviderEnabled(AndroidLocationManager.NETWORK_PROVIDER)
        }
    }

    fun getProviderStatus(
        failure: (Exception) -> Unit = { throw it },
        success: (LocationProviderStatus) -> Unit
    ) {
        runLocationSettingsOperation(onFailure = failure) {
            getGoogleLocationAccuracyEnabled providerStatus@{ googleLocationAccuracyEnabled ->
                val status = runLocationSettingsOperation(onFailure = failure) {
                    createProviderStatus(googleLocationAccuracyEnabled)
                } ?: return@providerStatus

                success(status)
            }
        }
    }

    private fun createProviderStatus(
        googleLocationAccuracyEnabled: Boolean?
    ): LocationProviderStatus {
        val googlePlayServicesAvailable = isGooglePlayServicesAvailable()

        return LocationProviderStatus(
            authorizationStatus = currentLocationAuthorizationStatus(),
            locationServicesEnabled = hasServicesEnabled(),
            iosBackgroundModeEnabled = null,
            gpsAvailable = isProviderEnabled(AndroidLocationManager.GPS_PROVIDER),
            networkAvailable = isProviderEnabled(AndroidLocationManager.NETWORK_PROVIDER),
            passiveAvailable = isProviderEnabled(AndroidLocationManager.PASSIVE_PROVIDER),
            googlePlayServicesAvailable = googlePlayServicesAvailable,
            googleLocationAccuracyEnabled = googleLocationAccuracyEnabled
        )
    }

    private fun isProviderEnabled(provider: String): Boolean {
        return try {
            locationManager.isProviderEnabled(provider)
        } catch (e: Exception) {
            false
        }
    }

    private fun hasBackgroundLocationPermission(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true

        return ContextCompat.checkSelfPermission(
            reactContext,
            Manifest.permission.ACCESS_BACKGROUND_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun currentLocationAuthorizationStatus(): LocationAuthorizationStatus {
        val foregroundGranted = listOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ).any { ContextCompat.checkSelfPermission(reactContext, it) == PackageManager.PERMISSION_GRANTED }
        return when {
            !foregroundGranted -> LocationAuthorizationStatus.DENIED
            hasBackgroundLocationPermission() -> LocationAuthorizationStatus.ALWAYS
            else -> LocationAuthorizationStatus.WHENINUSE
        }
    }

    private fun getGoogleLocationAccuracyEnabled(success: (Boolean?) -> Unit) {
        if (!isGooglePlayServicesAvailable()) {
            success(null)
            return
        }

        val didComplete = AtomicBoolean(false)
        val timeoutRunnable = Runnable {
            if (didComplete.compareAndSet(false, true)) {
                success(null)
            }
        }

        fun complete(value: Boolean?) {
            if (didComplete.compareAndSet(false, true)) {
                mainHandler.removeCallbacks(timeoutRunnable)
                success(value)
            }
        }

        mainHandler.postDelayed(timeoutRunnable, GOOGLE_LOCATION_ACCURACY_TIMEOUT_MS)

        try {
            LocationServices
                .getSettingsClient(reactContext)
                .isGoogleLocationAccuracyEnabled
                .addOnSuccessListener { enabled ->
                    complete(enabled)
                }
                .addOnFailureListener {
                    complete(null)
                }
                .addOnCanceledListener {
                    complete(null)
                }
        } catch (e: Exception) {
            complete(null)
        }
    }

    protected fun isGooglePlayServicesAvailable(): Boolean {
        return GoogleApiAvailability.getInstance()
            .isGooglePlayServicesAvailable(reactContext) == ConnectionResult.SUCCESS
    }
}

internal fun <T : Any> runLocationSettingsOperation(
    onFailure: (Exception) -> Unit,
    operation: () -> T
): T? {
    return try {
        operation()
    } catch (exception: Exception) {
        onFailure(exception)
        null
    }
}
