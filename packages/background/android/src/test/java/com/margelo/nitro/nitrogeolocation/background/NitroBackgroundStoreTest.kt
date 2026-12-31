package com.margelo.nitro.nitrogeolocation.background

import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.nitrogeobackground.BackgroundEventEnvelope
import com.margelo.nitro.nitrogeobackground.BackgroundEventType
import com.margelo.nitro.nitrogeobackground.BackgroundLocation
import com.margelo.nitro.nitrogeobackground.BackgroundLocationSource
import com.margelo.nitro.nitrogeobackground.GeolocationCoordinates
import com.margelo.nitro.nitrogeobackground.GetStoredBackgroundEventsOptions
import com.margelo.nitro.nitrogeobackground.BackgroundStorageOrder
import com.margelo.nitro.nitrogeobackground.GetStoredBackgroundLocationsOptions
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class NitroBackgroundStoreTest {
    private lateinit var store: NitroBackgroundStore

    @Before
    fun setUp() {
        store = NitroBackgroundStore(ApplicationProvider.getApplicationContext())
        store.clearEvents(null)
        store.clearLocations(null)
    }

    @After
    fun tearDown() {
        store.clearEvents(null)
        store.clearLocations(null)
        store.close()
    }

    @Test
    fun `background queue queries have covering order indexes`() {
        val indexes = mutableSetOf<String>()
        store.readableDatabase.rawQuery(
            "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_background_%'",
            null
        ).use { cursor ->
            while (cursor.moveToNext()) indexes += cursor.getString(0)
        }

        assertTrue("idx_background_locations_created_at" in indexes)
        assertTrue("idx_background_locations_sync_queue" in indexes)
        assertTrue("idx_background_locations_pending" in indexes)
        assertTrue("idx_background_events_created_at" in indexes)
        assertTrue("idx_background_events_pending" in indexes)
    }

    @Test
    fun `unsynced threshold check stops at the requested count`() {
        store.insertLocation(location("first", 1.0))
        store.insertLocation(location("second", 2.0))

        assertTrue(store.hasUnsyncedLocations(1))
        assertTrue(store.hasUnsyncedLocations(2))
        assertFalse(store.hasUnsyncedLocations(3))

        store.markSynced(arrayOf("first"))
        assertTrue(store.hasUnsyncedLocations(1))
        assertFalse(store.hasUnsyncedLocations(2))
    }

    @Test
    fun `location and event write shares one prune boundary`() {
        repeat(3) { index ->
            val location = location("location-$index", index.toDouble())
            store.insertLocationEventAndPrune(
                location,
                event("event-$index", location),
                maxLocations = 2,
                maxEvents = 2
            )
        }

        val locations = store.getLocations(
            GetStoredBackgroundLocationsOptions(10.0, null, true, true, null)
        )
        val events = store.getEvents(
            GetStoredBackgroundEventsOptions(null, 10.0, null, true, null)
        )

        assertEquals(2, locations.size)
        assertEquals(2, events.size)
    }

    @Test
    fun storedRowsFilterThenOrderAndLimitWithDeterministicTies() {
        for (id in listOf("b", "a", "c")) {
            val location = location(id, 1.0)
            store.insertLocationEventAndPrune(location, event("event-$id", location), 10, 10)
        }
        store.writableDatabase.execSQL("UPDATE background_locations SET created_at = 42")
        store.writableDatabase.execSQL("UPDATE background_events SET created_at = 42")
        val asc = GetStoredBackgroundLocationsOptions(1.0, null, true, false, null)
        val desc = GetStoredBackgroundLocationsOptions(1.0, null, true, false, BackgroundStorageOrder.DESC)
        assertEquals("b", store.getLocations(asc).single().id)
        assertEquals("c", store.getLocations(desc).single().id)
        assertEquals("event-b", store.getEvents(null).first().id)
        assertEquals("event-c", store.getEvents(GetStoredBackgroundEventsOptions(
            null, 1.0, null, true, BackgroundStorageOrder.DESC
        )).single().id)
        store.markSynced(arrayOf("b"))
        assertEquals("a", store.getLocations(asc).single().id)
        assertTrue(store.getLocations(GetStoredBackgroundLocationsOptions(0.0, null, true, true, null)).isEmpty())
        assertTrue(store.getEvents(GetStoredBackgroundEventsOptions(null, 0.0, null, true, null)).isEmpty())
    }

    private fun location(id: String, timestamp: Double) = BackgroundLocation(
        id,
        BackgroundLocationSource.BACKGROUND,
        true,
        null,
        false,
        timestamp,
        null,
        null,
        GeolocationCoordinates(
            37.5665,
            126.9780,
            null,
            5.0,
            null,
            null,
            null
        ),
        timestamp
    )

    private fun event(id: String, location: BackgroundLocation) = BackgroundEventEnvelope(
        notificationAction = null,
        location,
        null,
        null,
        null,
        null,
        null,
        null,
        id,
        BackgroundEventType.LOCATION,
        location.timestamp,
        false
    )
}
