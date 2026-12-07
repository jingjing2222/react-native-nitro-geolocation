package com.margelo.nitro.nitrogeolocation.background

import android.content.Context
import com.margelo.nitro.nitrogeolocation.BackgroundEventEnvelope

// The native store retains undelivered events until JavaScript reads them.
internal fun dispatchHostBackgroundTask(appContext: Context, event: BackgroundEventEnvelope) = Unit
