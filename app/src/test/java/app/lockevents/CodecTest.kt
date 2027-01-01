package app.lockevents

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CodecTest {
    @Test fun `takes the name as the phone writes it`() {
        assertEquals("LDAC", codecName("{codecName:LDAC,mCodecType:4,mCodecPriority:1000000,mSampleRate:0x8(96000)}"))
        assertEquals("aptX Adaptive", codecName("{codecName:aptX Adaptive,mCodecType:5,mCodecPriority:5001}"))
    }

    @Test fun `no name for what the phone does not know`() {
        for (text in listOf("UNKNOWN CODEC(9)", "INVALID CODEC", "null", "")) assertNull(codecName("{codecName:$text,mCodecType:9}"))
        assertNull(codecName("something else"))
    }
}
