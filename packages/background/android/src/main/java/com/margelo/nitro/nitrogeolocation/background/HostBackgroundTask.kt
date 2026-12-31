package com.margelo.nitro.nitrogeolocation.background

import android.content.Context
import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.margelo.nitro.nitrogeobackground.BackgroundEventEnvelope

internal fun dispatchHostBackgroundTask(appContext: Context, event: BackgroundEventEnvelope) {
    val intent = Intent(appContext, NitroBackgroundHeadlessTaskService::class.java)
        .putExtra("event", event.toJson().toString())
    appContext.startService(intent)
    HeadlessJsTaskService.acquireWakeLockNow(appContext)
}
