package com.margelo.nitro.nitrogeolocation

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.content.pm.PackageManager
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.google.android.gms.common.api.ResolvableApiException
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer
import java.lang.ref.WeakReference
import java.util.UUID
import java.util.concurrent.CopyOnWriteArraySet

object HostContext : NitroActivityInitializer {
    @Volatile lateinit var context: HostApplicationContext
        private set

    override fun onCreate(activity: NitroActivity) {
        if (!::context.isInitialized) context = HostApplicationContext(activity.applicationContext)
        context.attach(activity)
    }
}

internal fun hostApplicationContext() = HostContext.context

class HostApplicationContext(context: Context) : ContextWrapper(context) {
    @Volatile private var activityRef = WeakReference<NitroActivity>(null)
    val currentActivity get() = activityRef.get()
    private val listeners = CopyOnWriteArraySet<HostLifecycleListener>()

    internal fun attach(activity: NitroActivity) {
        activityRef = WeakReference(activity)
        activity.lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onResume(owner: LifecycleOwner) {
                listeners.forEach { it.onHostResume() }
            }
            override fun onPause(owner: LifecycleOwner) {
                listeners.forEach { it.onHostPause() }
            }
            override fun onDestroy(owner: LifecycleOwner) {
                if (currentActivity === activity) {
                    activityRef.clear()
                    if (!activity.isChangingConfigurations) listeners.forEach { it.onHostDestroy() }
                }
            }
        })
    }

    fun addLifecycleEventListener(listener: HostLifecycleListener) { listeners.add(listener) }
    fun removeLifecycleEventListener(listener: HostLifecycleListener) { listeners.remove(listener) }
    // NitroUI routes each result to the listener passed at launch time.
    fun addActivityEventListener(listener: HostActivityListener) = Unit
    fun removeActivityEventListener(listener: HostActivityListener) = Unit
}

interface HostLifecycleListener {
    fun onHostResume()
    fun onHostPause()
    fun onHostDestroy()
}

abstract class HostActivityListener {
    abstract fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?)
}

fun interface HostPermissionListener {
    fun onResult(code: Int, permissions: Array<String>, results: IntArray): Boolean
}

internal fun permissionActivity(activity: Activity) = (activity as? NitroActivity)?.let(::PermissionActivity)

internal class PermissionActivity(private val activity: NitroActivity) {
    fun requestPermissions(permissions: Array<String>, code: Int, listener: HostPermissionListener) {
        activity.runOnUiThread {
            activity.launchOnce(ActivityResultContracts.RequestMultiplePermissions(), permissions, emptyMap()) { result ->
                val grants = permissions.map {
                    if (result[it] == true) PackageManager.PERMISSION_GRANTED else PackageManager.PERMISSION_DENIED
                }
                listener.onResult(code, permissions, grants.toIntArray())
            }
        }
    }
}

internal fun startHostResolution(
    exception: ResolvableApiException, activity: Activity, requestCode: Int, listener: HostActivityListener
) {
    val request = IntentSenderRequest.Builder(exception.resolution).build()
    val cancelled = androidx.activity.result.ActivityResult(Activity.RESULT_CANCELED, null)
    (activity as NitroActivity).launchOnce(ActivityResultContracts.StartIntentSenderForResult(), request, cancelled) {
        listener.onActivityResult(activity, requestCode, it.resultCode, it.data)
    }
}

private fun <I, O> NitroActivity.launchOnce(
    contract: ActivityResultContract<I, O>, input: I, cancelled: O, complete: (O) -> Unit
) {
    if (isFinishing || isDestroyed) { complete(cancelled); return }
    val key = "nitro-geolocation-" + UUID.randomUUID()
    lateinit var launcher: androidx.activity.result.ActivityResultLauncher<I>
    val observer = object : DefaultLifecycleObserver {
        override fun onDestroy(owner: LifecycleOwner) {
            launcher.unregister()
            complete(cancelled)
        }
    }
    launcher = activityResultRegistry.register(key, contract) {
        lifecycle.removeObserver(observer)
        launcher.unregister()
        complete(it)
    }
    lifecycle.addObserver(observer)
    try {
        launcher.launch(input)
    } catch (e: RuntimeException) {
        lifecycle.removeObserver(observer)
        launcher.unregister()
        complete(cancelled)
    }
}
