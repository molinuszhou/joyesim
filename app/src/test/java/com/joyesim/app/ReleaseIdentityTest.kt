package com.joyesim.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ReleaseIdentityTest {
    @Test fun playApplicationIdIsStable() {
        assertEquals("com.joyelleasia.esim", BuildConfig.APPLICATION_ID)
    }

    @Test fun publicationVersionIsNotAnInternalBuildLabel() {
        assertTrue(BuildConfig.VERSION_NAME.matches(Regex("\\d+\\.\\d+\\.\\d+")))
        assertTrue(BuildConfig.VERSION_CODE >= 105)
    }

    @Test fun releaseIsNotDebuggable() {
        if (BuildConfig.BUILD_TYPE == "release") assertFalse(BuildConfig.DEBUG)
    }
}
