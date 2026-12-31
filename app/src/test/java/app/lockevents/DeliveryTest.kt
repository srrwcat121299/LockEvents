package app.lockevents

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** The texts are made up: replace them by those of real notifications as they turn up. */
class DeliveryTest {
    private val now = 1_800_000_000_000L
    private val grab = "com.grabtaxi.passenger"
    private val be = "xyz.be.customer"
    private fun posted(vararg lines: String, app: String = grab, ago: Int = 0, ongoing: Boolean = true) =
        Posted(app, now - ago * 60_000L, ongoing, lines.toList())
    private fun one(vararg lines: String, ongoing: Boolean = true) = deliveries(listOf(posted(*lines, ongoing = ongoing)), now).singleOrNull()

    @Test fun `reads driver, plate, time and host`() {
        val order = one("Đơn hàng đang được giao", "Tài xế Nguyễn Văn Tuấn • 59X1-234.56", "Dự kiến 10 - 12 phút", "Đơn nhóm của Lan Anh")!!
        assertEquals("Đang giao", order.status)
        assertEquals("Nguyễn Văn Tuấn", order.driver)
        assertEquals("59X1-234.56", order.line)
        assertEquals("Lan Anh", order.host)
        assertEquals("12'", order.eta(now))
        assertEquals("còn 12 phút", order.arrives(now))
        assertNull(order.more)
    }

    @Test fun `keeps one more line that says something else`() {
        val order = one("Đang giao", "Tài xế Minh", "Cơm Tấm Ba Ghiền", "Dự kiến 18:45")!!
        assertEquals("Cơm Tấm Ba Ghiền", order.more)
        assertEquals("lúc 18:45", order.arrives(now))
    }

    @Test fun `orders keep their places whoever has news`() {
        fun apps(grabAgo: Int, beAgo: Int) =
            deliveries(listOf(posted("Đang giao", ago = grabAgo), posted("Đang giao", app = be, ago = beAgo)), now).map { it.app }
        assertEquals(listOf(grab, be), apps(1, 5))
        assertEquals(listOf(grab, be), apps(5, 1))
    }

    @Test fun `reads the made-up orders of rear-fake`() {
        val grab = one("Đơn hàng đang được giao", "Cơm Tấm Ba Ghiền", "Tài xế Nguyễn Văn Tuấn", "SĐT 0901 234 567", "Honda Wave • 59X1-234.56", "Dự kiến 12 phút", "Đơn nhóm của Lan Anh", ongoing = false)!!
        assertEquals(listOf("Đang giao", "Nguyễn Văn Tuấn", "0901 234 567", "59X1-234.56 · Honda Wave", "Lan Anh", "Cơm Tấm Ba Ghiền"), listOf(grab.status, grab.driver, grab.phone, grab.ride, grab.host, grab.more))
        assertEquals("Đang làm", one("Nhà hàng đang chuẩn bị món", "Bún Bò Huế O Xuân", ongoing = false)!!.status)
        assertNull(one("Đơn hàng đã được giao", "Chúc bạn ngon miệng", ongoing = false))
    }

    @Test fun `reads the vehicle`() {
        fun ride(text: String) = one("Đang giao", text)!!.ride
        assertEquals("59X1-234.56 · Honda Wave Alpha", ride("Honda Wave Alpha 59X1-234.56"))
        assertEquals("59X1-234.56 · Honda Vision", ride("59X1-234.56 • Honda Vision màu đỏ"))
        assertEquals("51A-123.45 · VinFast VF 5", ride("Xe VinFast VF 5, 51A-123.45"))
        assertEquals("Xe máy điện", ride("Giao bằng xe máy điện"))
        assertEquals("", ride("Kiara Bakery"))
    }

    @Test fun `reads the phone of the driver, not of the customer or a hotline`() {
        fun phone(text: String) = one("Đang giao", text)!!.phone
        for (text in listOf("Tài xế Minh 0901234567", "Gọi +84 901 234 567", "0901.234.567", "SĐT: 090-123-4567")) assertEquals("0901 234 567", phone(text))
        for (text in listOf("Giao đến Lan, 0901234567", "SĐT người nhận 0901234567", "Hotline 0901234567", "Mã đơn 0901234567", "Gọi 19001234")) assertNull(phone(text))
    }

    @Test fun `minutes count down from the post, and vanish when over`() {
        val order = deliveries(listOf(posted("Đang giao", "Còn 12 phút", ago = 5)), now).single()
        assertEquals("7'", order.eta(now))
        assertEquals("", order.eta(now + 8 * 60_000L))
        assertEquals("18:45", one("Đang giao", "Dự kiến 18:30 - 18:45")!!.eta(now))
    }

    @Test fun `plates as they are written`() {
        for (plate in listOf("59X1-234.56", "59-X1 234.56", "51A-123.45", "59X1 2345", "59AA-12345", "29H 12345"))
            assertEquals(plate, one("Đang giao", "Xe $plate, áo xanh")!!.plate)
        for (other in listOf("Mã đơn GF-59X123456", "Gọi 0901234567", "Tổng 125.000đ")) assertNull(one("Đang giao", other)!!.plate)
    }

    @Test fun `statuses`() {
        fun status(text: String) = one(text)?.status
        assertEquals("Đang lấy", status("Tài xế đã đến nhà hàng"))
        assertEquals("Đã đến", status("Tài xế đã đến"))
        assertEquals("Đang đến", status("Tài xế đang đến"))
        assertEquals("Đang làm", status("Nhà hàng đang chuẩn bị món"))
        assertEquals("Tìm tài xế", status("Đang tìm tài xế cho bạn"))
        assertEquals("Đang giao", status("Your order is on the way"))
        assertNull(status("Đơn hàng đã được giao"))
        assertNull(status("Đơn hàng đã bị huỷ"))
        assertNull(status("Đánh giá chuyến đi của bạn"))
        assertEquals("Đang giao", status("Đang giao\nĐã giao")) // the steps to come
    }

    @Test fun `no name where there is none`() {
        assertNull(one("Tài xế Đang Đến")!!.driver)
        assertNull(one("Tài xế Grab đang giao đơn của bạn")!!.driver)
        assertEquals("Tài xế đang đến", one("Tài xế đang đến")!!.line)
        assertEquals("Minh", one("Đang giao", "Minh là tài xế của bạn")!!.driver)
    }

    @Test fun `adverts and old news are left out`() {
        assertEquals("Đang giao", one("Đơn hàng đang giao", "Mã đơn GF-123", ongoing = false)!!.status)
        assertNull(one("Món ngon đang đến", "Giảm 50% hôm nay", ongoing = false))
        assertEquals(0, deliveries(listOf(posted("Đang giao", ago = 100, ongoing = false)), now).size)
        assertEquals(1, deliveries(listOf(posted("Đang giao", ago = 100)), now).size)
        assertEquals(0, deliveries(listOf(posted("Đang giao", app = "com.zing.zalo")), now).size)
    }

    @Test fun `one for each app, by its latest news`() {
        val all = listOf(
            posted("Đang giao", ago = 9), posted("Đơn hàng đã được giao", ago = 1, ongoing = false),
            posted("Đang chuẩn bị", app = be, ago = 8), posted("Đang giao", app = be, ago = 2),
        )
        assertEquals(listOf(be to "Đang giao"), deliveries(all, now).map { it.app to it.status })
    }

    @Test fun `the host may be in another notification`() {
        val all = listOf(posted("Lan đã mời bạn vào đơn nhóm", ago = 30, ongoing = false), posted("Đang giao"))
        assertEquals("Lan", deliveries(all, now).single().host)
    }
}
