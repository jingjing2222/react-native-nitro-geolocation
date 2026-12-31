package com.margelo.nitro.nitrogeolocation.background

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.nitrogeobackground.BackgroundTrackingMode
import com.margelo.nitro.nitrogeobackground.GetStoredBackgroundEventsOptions
import com.margelo.nitro.nitrogeobackground.GetStoredBackgroundLocationsOptions
import com.margelo.nitro.nitrogeobackground.LocationAuthorizationStatus
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class NitroBackgroundUpgradeTest {
    @Test
    fun preservesV2QueueGeofencesAndPermissionsAcrossRestartAndRollback() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val filename = "nitro_background_location.db"
        val legacyPrefs = context.getSharedPreferences("nitro_background_location", Context.MODE_PRIVATE)
        legacyPrefs.edit()
            .putBoolean("configured", true)
            .putBoolean("running", true)
            .putBoolean("startOnBoot", true)
            .putString("notificationTitle", "Tracking")
            .putString("notificationText", "Active")
            .putString("trackingMode", "ACTIVITYAWARE")
            .putBoolean("androidRequestIgnoreBatteryOptimizations", true)
            .commit()

        // Seed the wire data without the new Kotlin types or serialization helpers.
        NitroBackgroundStore(context).use { store ->
            val db = store.writableDatabase
            assertEquals(context.getDatabasePath(filename).absolutePath, db.path)
            assertEquals(4, db.version)
            db.execSQL("""
                INSERT INTO background_locations
                    (id, latitude, longitude, accuracy, timestamp, source, recorded_at, created_at, delivered_to_js, synced)
                VALUES ('pending', 37, 127, 5, 1, 'BACKGROUND', 1, 1, 0, 0),
                       ('sent', 37, 127, 5, 2, 'BACKGROUND', 2, 2, 1, 1)
            """)
            db.execSQL("""
                INSERT INTO background_events
                    (id, type, location_id, payload, timestamp, created_at, delivered_to_js)
                VALUES ('fix', 'LOCATION', 'pending', NULL, 1, 1, 0),
                       ('status', 'PROVIDERCHANGE', NULL,
                        '{"locationServicesEnabled":true,"authorizationStatus":"always","backgroundModeEnabled":true}',
                        2, 2, 1)
            """)
            db.execSQL("""
                INSERT INTO geofences
                    (identifier, latitude, longitude, radius, notify_on_entry, notify_on_exit, notify_on_dwell, created_at)
                VALUES ('office', 37, 127, 65, 1, 1, 0, 3)
            """)
        }

        val settings = NitroBackgroundConfigStore(
            context.getSharedPreferences(BACKGROUND_LOCATION_PREFS, Context.MODE_PRIVATE)
        )
        val config = requireNotNull(settings.restore())
        assertEquals(BackgroundTrackingMode.ACTIVITYAWARE, config.trackingMode)
        assertEquals(true, config.startOnBoot)
        settings.persist(config)
        assertTrue(legacyPrefs.getBoolean("running", false))
        assertTrue(legacyPrefs.getBoolean("androidRequestIgnoreBatteryOptimizations", false))

        NitroBackgroundStore(context).use { store ->
            assertEquals("pending", store.getLocations(null).single().id)
            val records = store.getLocations(GetStoredBackgroundLocationsOptions(null, null, true, true, null))
            assertEquals(listOf("pending", "sent"), records.map { it.id })
            assertTrue(records.last().synced && records.last().deliveredToJS)
            val pending = store.getEvents(null).single()
            assertEquals("fix", pending.id)
            assertEquals("pending", pending.event.location?.id)
            val status = store.getEvents(GetStoredBackgroundEventsOptions(null, null, null, true, null)).last()
            assertTrue(status.deliveredToJS && status.event.deliveredToJS)
            val provider = requireNotNull(status.event.providerStatus)
            assertEquals(LocationAuthorizationStatus.ALWAYS, provider.authorizationStatus)
            assertNull(provider.iosBackgroundModeEnabled)
            assertFalse(provider.toJson().has("backgroundModeEnabled"))
            assertEquals("office", store.getGeofences().single().identifier)
            store.insertEvent(status.event.copy(id = "v3-status"))
            store.markSynced(arrayOf("pending"))
        }

        // v2 uses a strict getBoolean, so omission would discard the whole provider payload.
        context.openOrCreateDatabase(filename, Context.MODE_PRIVATE, null).use { db ->
            assertEquals(4, db.version)
            db.rawQuery("SELECT payload FROM background_events WHERE id = 'v3-status'", null).use {
                assertTrue(it.moveToFirst())
                assertTrue(JSONObject(it.getString(0)).getBoolean("backgroundModeEnabled"))
            }
            db.rawQuery("SELECT synced, delivered_to_js FROM background_locations WHERE id = 'pending'", null).use {
                assertTrue(it.moveToFirst())
                assertEquals(1, it.getInt(0))
                assertEquals(0, it.getInt(1))
            }
        }
    }
}
