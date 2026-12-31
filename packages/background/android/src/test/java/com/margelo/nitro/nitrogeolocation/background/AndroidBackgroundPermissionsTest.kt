package com.margelo.nitro.nitrogeolocation.background

import android.Manifest.permission.ACCESS_BACKGROUND_LOCATION
import android.Manifest.permission.ACCESS_COARSE_LOCATION
import android.Manifest.permission.ACCESS_FINE_LOCATION
import android.Manifest.permission.POST_NOTIFICATIONS
import android.app.Activity
import android.app.Application
import android.provider.Settings
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.nitrogeobackground.AccuracyAuthorization
import com.margelo.nitro.nitrogeobackground.BackgroundPermissionStatus
import com.margelo.nitro.nitrogeobackground.PermissionStatus
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
class AndroidBackgroundPermissionsTest {
    @Test
    @Config(sdk = [34])
    fun onlyExplicitSettingsActionLaunchesAnIntentAndRecheckingReadsTheNewGrant() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val activity = Robolectric.buildActivity(Activity::class.java).setup().get()
        val permissions = AndroidBackgroundPermissions(app) { null }
        shadowOf(app).denyPermissions(ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION, ACCESS_BACKGROUND_LOCATION)
        val first = permissions.checkBackgroundPermission(activity)
        assertEquals(PermissionStatus.DENIED, first.foreground)
        assertEquals(BackgroundPermissionStatus.DENIED, first.background)
        assertNull(shadowOf(app).nextStartedActivity)

        shadowOf(app).grantPermissions(ACCESS_COARSE_LOCATION, POST_NOTIFICATIONS)
        val result = permissions.requestBackgroundPermission(activity)
        assertEquals(PermissionStatus.GRANTED, result.foreground)
        assertEquals(AccuracyAuthorization.REDUCED, result.accuracyAuthorization)
        assertEquals(BackgroundPermissionStatus.DENIED, result.background)
        assertEquals(false, result.canRequestBackgroundInline)
        assertNull(shadowOf(app).nextStartedActivity)

        permissions.openAppLocationSettings()
        val settings = shadowOf(app).nextStartedActivity
        assertEquals(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, settings.action)
        assertEquals("package:${app.packageName}", settings.dataString)
        assertNull(shadowOf(app).nextStartedActivity)
        shadowOf(app).grantPermissions(ACCESS_BACKGROUND_LOCATION, ACCESS_FINE_LOCATION)
        val refreshed = permissions.checkBackgroundPermission(activity)
        assertEquals(BackgroundPermissionStatus.GRANTED, refreshed.background)
        assertEquals(AccuracyAuthorization.FULL, refreshed.accuracyAuthorization)
        assertNull(shadowOf(app).nextStartedActivity)
    }

    @Test
    @Config(sdk = [28])
    fun preAndroidTenUsesTheForegroundGrantForBothScopes() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val permissions = AndroidBackgroundPermissions(app) { null }
        shadowOf(app).grantPermissions(ACCESS_COARSE_LOCATION)
        val granted = permissions.checkBackgroundPermission()
        assertEquals(PermissionStatus.GRANTED, granted.foreground)
        assertEquals(BackgroundPermissionStatus.GRANTED, granted.background)
        shadowOf(app).denyPermissions(ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION)
        assertEquals(BackgroundPermissionStatus.DENIED, permissions.checkBackgroundPermission().background)
        assertNull(shadowOf(app).nextStartedActivity)
    }
}
