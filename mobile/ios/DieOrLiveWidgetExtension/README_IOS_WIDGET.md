# iOS Widget Extension – Die or Live

App chính đã gọi `HomeWidget.setAppGroupId('group.com.trancongtien.dieorlive')` và ghi dữ liệu qua `HomeWidget.saveWidgetData`. Để widget hiển thị trên màn hình chính iOS, cần tạo **Widget Extension** trong Xcode và dùng App Group chung.

## Bước 1: Tạo Widget Extension trong Xcode

1. Mở **Xcode**: `open ios/Runner.xcworkspace`
2. **File → New → Target**
3. Chọn **Widget Extension** (trong phần iOS), Next
4. Điền:
   - **Product Name**: `DieOrLiveWidgetExtension`
   - **Include Configuration App Intent**: bỏ chọn (không bắt buộc)
5. Finish. Khi hỏi **Activate "DieOrLiveWidgetExtension" scheme?** → Activate

## Bước 2: Thêm App Group cho Extension

1. Chọn project (Runner) → chọn target **DieOrLiveWidgetExtension**
2. Tab **Signing & Capabilities** → **+ Capability**
3. Thêm **App Groups**
4. Tick (hoặc thêm) group: `group.com.trancongtien.dieorlive` (trùng với app chính)

Nếu Xcode tạo file entitlements mới, đảm bảo trong đó có:

```xml
<key>com.apple.security.application-groups</key>
<array>
    <string>group.com.trancongtien.dieorlive</string>
</array>
```

Có thể dùng file mẫu: `DieOrLiveWidgetExtension/DieOrLiveWidgetExtension.entitlements`.

## Bước 3: Thay code Swift của Widget

1. Trong target **DieOrLiveWidgetExtension**, xóa hoặc thay thế file Swift mặc định (ví dụ `DieOrLiveWidgetExtension.swift`).
2. Thêm vào target file: **`DieOrLiveWidgetExtension/DieOrLiveWidget.swift`** (nội dung đã có sẵn trong repo).
   - Trong Xcode: chuột phải target → **Add Files to "Runner"…** → chọn folder `DieOrLiveWidgetExtension` và file `DieOrLiveWidget.swift`, tick target **DieOrLiveWidgetExtension**.
3. Đảm bảo widget dùng **kind** = `"DieOrLiveWidget"` (đã đặt trong `DieOrLiveWidget.swift`) để khớp với `HomeWidget.updateWidget(iOSName: 'DieOrLiveWidget')` bên Flutter.

## Bước 4: Build và chạy

1. Chọn scheme **Runner** (app chính) hoặc **DieOrLiveWidgetExtension** (chỉ extension).
2. Build (Cmd+B). Chạy app trên simulator/device.
3. Thêm widget: màn hình chính → long press → **+** → tìm **Die or Live** → thêm widget.

## Lưu ý

- **App Group** phải giống nhau ở Runner và DieOrLiveWidgetExtension: `group.com.trancongtien.dieorlive`.
- Key dữ liệu phải trùng với Flutter: `checked_in_today`, `streak`, `total_check_ins`, `user_name`, `days_lived`.
- Sau khi đăng nhập / điểm danh trong app, Flutter gọi `updateHomeWidget()` → `HomeWidget.updateWidget(iOSName: 'DieOrLiveWidget')` → WidgetKit reload timeline → widget cập nhật.
