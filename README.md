# Sự kiện sắp tới

App Android hiện các sự kiện sắp tới trong lịch lên **màn hình khoá**, kèm một thẻ cho **màn hình sau của Xiaomi 17 Pro Max**: đồng hồ, thời tiết, icon app có thông báo và 3 sự kiện gần nhất, trên nền TP. Hồ Chí Minh thay đổi theo giờ và thời tiết.

![Thẻ màn hình sau ở các giờ và kiểu thời tiết khác nhau](docs/preview.jpg)

*Ảnh dựng trên máy tính với sự kiện mẫu. Phông chữ trên điện thoại sẽ hơi khác.*

## Có gì

**App**

- Hiện tối đa 4 sự kiện trong 12 tháng tới trên màn hình khoá, tự cập nhật khi lịch thay đổi, khi sự kiện bắt đầu hoặc kết thúc, và khi sang ngày mới.
- Sự kiện của bạn trong 30 ngày tới được ưu tiên hơn ngày lễ. Sự kiện trùng ở hai lịch chỉ hiện một lần.
- Không có quyền truy cập Internet. Dữ liệu lịch không rời khỏi máy.

**Thẻ màn hình sau**

- Đồng hồ, ngày, nhiệt độ cao/thấp, dự báo 4 giờ tới, 3 sự kiện và tối đa 5 icon app có thông báo.
- Bitexco, Landmark 81, cầu Ba Son và tháp Vietcombank bên sông Sài Gòn. Màu trời, mặt trời và mặt trăng đi theo giờ mọc, lặn thật.
- Trên sông có Waterbus, taxi sông, du thuyền, ghe và lục bình. Trên bờ có người đi lại theo giờ và thời tiết: tập dưỡng sinh buổi sáng, quán cà phê ban ngày, che ô khi mưa.

## Cài app

Cần JDK 17 và Android SDK 35. Điện thoại cần Android 13 trở lên.

```
gradlew testDebugUnitTest assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk
```

Trên HyperOS, cần bật thêm:

1. **Quyền Lịch:** chọn "Luôn cho phép". Nếu chỉ cho phép khi dùng app, thông báo không tự cập nhật được.
2. **Cài đặt thông báo:** bật "Thông báo Màn hình khóa", rồi bật tiếp trong danh mục "Sự kiện trên màn hình khoá".
3. **Tự khởi chạy**, và đặt pin thành "Không hạn chế", để thông báo quay lại sau khi khởi động máy.
4. **Quyền truy cập thông báo**, nếu muốn màn hình sau hiện icon app. App chỉ xem app nào có thông báo và lúc nào, không đọc nội dung.

Để ký bản phát hành, tạo `keystore.properties` ở thư mục gốc với `storeFile`, `storePassword`, `keyAlias` và `keyPassword`. File này và file khoá không được đưa vào git.

## Cài thẻ màn hình sau

Không cần root. Thẻ được **ghi đè lên một thẻ AI có sẵn** trên máy, vì HyperOS không cho thêm thẻ tự làm. Bản gốc của thẻ đó được lưu vào `rear/backup` trước khi ghi đè.

Cần có:

- App ở trên đã cài và đã cấp quyền.
- Python 3.10 trở lên, `adb`, và Edge hoặc Chrome trên Windows để vẽ nền.
- Trên màn hình sau: thẻ thời tiết theo giờ của Xiaomi, và một thẻ AI mà bạn chấp nhận thay thế.

```
python rear/card.py build        # tạo thẻ từ thẻ thời tiết trên máy
python rear/card.py list         # xem các thẻ AI trên máy
python rear/card.py install ID   # ghi đè thẻ ID
python rear/card.py restore ID   # trả lại thẻ gốc
```

Sau khi `install` hoặc `restore`, vào cài đặt màn hình sau, gỡ thẻ đó rồi thêm lại.

## Giới hạn

- Mới chạy trên một máy: Xiaomi 17 Pro Max, HyperOS 4. Một bản cập nhật của Xiaomi có thể làm thẻ ngừng hoạt động.
- Chưa đo mức hao pin của phần chuyển động.
- Khi màn hình sau mờ đi (AOD), cảnh đứng yên và được thiết kế để vẽ lại mỗi phút.

## Mã nguồn

| Nơi | Việc |
|---|---|
| `app/src/main/java/app/lockevents/Events.kt` | Chọn và ghi nhãn sự kiện, có test đi kèm |
| `app/src/main/java/app/lockevents/Refresh.kt`, `PinService.kt` | Thông báo trên màn hình khoá |
| `app/src/main/java/app/lockevents/Rear.kt` | Cấp dữ liệu cho màn hình sau, chỉ cho app màn hình sau của Xiaomi và adb |
| `rear/card.py` | Bố cục thẻ, dựng và cài thẻ |
| `rear/sky.js` | Vẽ bầu trời và thành phố |
| `rear/life.js` | Vẽ tàu thuyền, người và xe chuyển động |

Repo không chứa file nào của Xiaomi: `card.py` lấy thẻ thời tiết từ chính điện thoại của bạn. Dự án không liên quan tới Xiaomi hay các hãng tàu được vẽ trong nền.

## Giấy phép

[MIT](LICENSE). Không bao gồm các biểu tượng thời tiết của Xiaomi xuất hiện trong ảnh minh hoạ.
