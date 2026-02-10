# Die or Live 💖

Ứng dụng điểm danh hàng ngày - Giúp bạn và người thân theo dõi sức khỏe mỗi ngày.

## Tính năng chính

### 1. Đăng ký / Đăng nhập
- Đăng ký bằng email và mật khẩu
- Đăng nhập với Firebase Authentication
- Quên mật khẩu

### 2. Hồ sơ cá nhân
- Cập nhật thông tin: Họ tên, giới tính, ngày sinh, số điện thoại
- Hiển thị số ngày/tháng/năm đã sống từ ngày sinh

### 3. Liên hệ khẩn cấp
- Thêm thông tin người thân để liên lạc khẩn cấp
- Hỗ trợ nhiều liên hệ, có thể đặt liên hệ chính

### 4. Điểm danh hàng ngày
- Nút điểm danh trên màn hình chính
- Hiển thị streak (chuỗi ngày điểm danh liên tiếp)
- Thống kê tổng số lần điểm danh

### 5. Thông báo nhắc nhở
- Push notification vào lúc 8:00 và 11:00 sáng nếu chưa điểm danh
- Gửi email cảnh báo đến người thân nếu không điểm danh 2 ngày

## Cài đặt

### Yêu cầu
- Flutter SDK 3.10+
- Node.js 18+
- PostgreSQL 14+
- Firebase project (với Authentication và Cloud Messaging)

### Backend Setup

1. **Tạo database PostgreSQL:**
```bash
createdb die_or_live
```

2. **Chạy schema:**
```bash
cd backend
psql -d die_or_live -f src/database/schema.sql
```

3. **Cấu hình environment:**
```bash
cp .env.example .env
# Chỉnh sửa .env với thông tin của bạn
```

4. **Cài đặt Firebase Admin SDK:**
- Tải service account key từ Firebase Console
- Lưu vào `backend/src/config/serviceAccountKey.json`

5. **Chạy server:**
```bash
npm install
npm run dev
```

### Mobile Setup

1. **Cấu hình Firebase:**
- Tạo project trên Firebase Console
- Bật Authentication (Email/Password)
- Bật Cloud Messaging
- Tải `google-services.json` (Android) và `GoogleService-Info.plist` (iOS)
- Chạy `flutterfire configure` để cập nhật `firebase_options.dart`

2. **Cập nhật API URL:**
Chỉnh sửa `lib/config/api_config.dart`:
```dart
static const String baseUrl = 'http://YOUR_BACKEND_URL:3000/api';
```

3. **Cài đặt dependencies:**
```bash
cd mobile
flutter pub get
```

4. **Chạy app:**
```bash
flutter run
```

## Cấu trúc dự án

```
die_or_live/
├── backend/                 # Node.js Backend
│   ├── src/
│   │   ├── config/         # Database, Firebase, Email config
│   │   ├── database/       # SQL schema
│   │   ├── middleware/     # Auth middleware
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Notification, Scheduler services
│   │   └── index.js        # Entry point
│   └── package.json
│
└── mobile/                  # Flutter App
    └── lib/
        ├── config/         # API configuration
        ├── models/         # Data models
        ├── providers/      # State management
        ├── screens/        # UI screens
        ├── services/       # API, Auth, Notification services
        ├── theme/          # App theme
        └── main.dart       # Entry point
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/sync | Sync user với backend |
| GET | /api/auth/me | Lấy thông tin user hiện tại |
| GET | /api/profile | Lấy profile user |
| PUT | /api/profile | Cập nhật profile |
| PUT | /api/profile/fcm-token | Cập nhật FCM token |
| GET | /api/contacts | Lấy danh sách liên hệ khẩn cấp |
| POST | /api/contacts | Thêm liên hệ mới |
| PUT | /api/contacts/:id | Cập nhật liên hệ |
| DELETE | /api/contacts/:id | Xóa liên hệ |
| GET | /api/checkin | Lấy lịch sử điểm danh |
| GET | /api/checkin/today | Kiểm tra điểm danh hôm nay |
| POST | /api/checkin | Điểm danh |
| GET | /api/checkin/stats | Lấy thống kê điểm danh |

## Scheduler Jobs

Backend tự động chạy các job sau:
- **8:00 AM**: Gửi nhắc nhở cho users chưa điểm danh
- **11:00 AM**: Gửi nhắc nhở lần 2
- **12:00 PM**: Kiểm tra và gửi email khẩn cấp
- **9:00 PM**: Kiểm tra và gửi email khẩn cấp

## License

MIT License
