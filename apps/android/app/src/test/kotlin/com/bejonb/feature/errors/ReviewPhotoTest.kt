package com.bejonb.feature.errors

import android.content.Context
import android.net.Uri
import com.bejonb.system.ErrorAttachmentStore
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import java.io.File

@RunWith(RobolectricTestRunner::class)
class ReviewPhotoTest {

    @Test
    fun `importFromUri persists photo durably and survives clearCaptures`() {
        val context: Context = RuntimeEnvironment.getApplication()
        val store = ErrorAttachmentStore(context)
        val captureDir = File(context.cacheDir, "captures").apply { mkdirs() }
        val tempFile = File(captureDir, "temp_capture.jpg")
        val payload = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 1, 2, 3, 4)
        tempFile.writeBytes(payload)

        val storedName = store.importFromUri(Uri.fromFile(tempFile))
        assertNotNull(storedName)

        store.clearCaptures()
        assertTrue(!tempFile.exists())

        val resolved = store.resolveLocalFile(storedName)
        assertNotNull(resolved)
        assertArrayEquals(payload, resolved!!.readBytes())
        assertNull(store.resolveLocalFile(null))
        assertNull(store.resolveLocalFile(""))
        assertNull(store.resolveLocalFile("missing.jpg"))
    }
}
