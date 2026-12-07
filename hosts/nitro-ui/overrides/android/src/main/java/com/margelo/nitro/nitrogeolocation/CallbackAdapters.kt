package com.margelo.nitro.nitrogeolocation

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget

internal fun <T> Callback<(T) -> Unit>.asListener(): (T) -> Unit = { callAndForget(it) }
internal fun Callback<() -> Unit>.asAction(): () -> Unit = { callAndForget() }
