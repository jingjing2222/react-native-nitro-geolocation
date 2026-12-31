package com.margelo.nitro.nitrogeobackground

import com.google.android.gms.location.Granularity

internal fun AndroidGranularity?.gmsGranularity(): Int {
    return when (this) {
        AndroidGranularity.COARSE -> Granularity.GRANULARITY_COARSE
        AndroidGranularity.FINE -> Granularity.GRANULARITY_FINE
        AndroidGranularity.PERMISSION,
        null -> Granularity.GRANULARITY_PERMISSION_LEVEL
    }
}
