package com.margelo.nitro.nitrogeobackground

import android.app.Activity
import com.facebook.react.modules.core.PermissionAwareActivity
import com.google.android.gms.common.api.ResolvableApiException
import com.margelo.nitro.NitroModules

typealias HostApplicationContext = com.facebook.react.bridge.ReactApplicationContext
typealias HostLifecycleListener = com.facebook.react.bridge.LifecycleEventListener
typealias HostActivityListener = com.facebook.react.bridge.BaseActivityEventListener
typealias HostPermissionListener = com.facebook.react.modules.core.PermissionListener

internal fun hostApplicationContext() = requireNotNull(NitroModules.applicationContext)
internal fun permissionActivity(activity: Activity) = activity as? PermissionAwareActivity

internal fun startHostResolution(
    exception: ResolvableApiException,
    activity: Activity,
    requestCode: Int,
    listener: HostActivityListener
) = exception.startResolutionForResult(activity, requestCode)
