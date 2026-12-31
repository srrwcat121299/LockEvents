"""Posts a made-up order on the phone, to try the card without a real one. Only the debug build of the app believes it.

    python rear/fake.py grab          also be, shopee; the same again starts its minutes anew
    python rear/fake.py grab done     the order has arrived and goes from the card
"""
import sys, time
import card

# package, title, lines: made up, not the words of the real apps
ORDERS = dict(
    grab=("com.grabtaxi.passenger", "Đơn hàng đang được giao", ["Cơm Tấm Ba Ghiền", "Tài xế Nguyễn Văn Tuấn", "SĐT 0901 234 567", "Honda Wave • 59X1-234.56", "Dự kiến 12 phút", "Đơn nhóm của Lan Anh"]),
    be=("xyz.be.customer", "Tài xế đang đến", ["Tài xế Trần Minh", "SĐT 0907 654 321", "Toyota Vios • 51A-123.45", "Dự kiến 5 phút"]),
    shopee=("com.deliverynow", "Nhà hàng đang chuẩn bị món", ["Bún Bò Huế O Xuân"]),
)


def quoted(part):
    """For the phone's own shell, which takes the line apart again. In plain ASCII, and short: an old adb on Windows loses
    all other letters, and takes no more than 1024."""
    return "$'" + "".join(chr(b) if 32 <= b < 127 and b not in b"'\\" else f"\\{b:03o}" for b in part.encode()) + "'"


def post(app, done=False):
    package, title, lines = ORDERS[app]
    if done:
        title, lines = "Đơn hàng đã được giao", ["Chúc bạn ngon miệng"]
    command = ["cmd", "notification", "post", "-t", title, "-S", "inbox"]
    for line in lines:
        command += ["--line", line]
    card.adb("shell", " ".join(map(quoted, command + [package, lines[0]])))
    time.sleep(1)  # the app hears of it a moment later
    print(card.adb("shell", "content query --uri content://app.lockevents.rear/events").strip())


if __name__ == "__main__":
    match sys.argv[1:]:
        case [app] if app in ORDERS: post(app)
        case [app, "done"] if app in ORDERS: post(app, True)
        case _: sys.exit(__doc__)
