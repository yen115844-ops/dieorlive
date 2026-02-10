# Die or Live - Backend API

Backend Node.js + PostgreSQL cho ứng dụng Die or Live.

## 📋 Yêu cầu

- Node.js 18+
- PostgreSQL 14+
- Firebase Project (để gửi push notifications)
- Gmail account (để gửi email cảnh báo)

## 🚀 Cài đặt

### 1. Cài đặt dependencies

```bash
cd backend
npm install
```

### 2. Tạo Database PostgreSQL

```bash
# Tạo database
createdb die_or_live

# Hoặc dùng psql
psql -U postgres
CREATE DATABASE die_or_live;
\q

# Chạy schema để tạo tables
psql -d die_or_live -f src/database/schema.sql
```

### 3. Cấu hình Environment Variables

```bash
# Copy file mẫu
cp .env.example .env

# Chỉnh sửa .env với thông tin của bạn
```

**Nội dung file `.env`:**

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=die_or_live
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3000
NODE_ENV=development

# Email Configuration (Gmail)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-firebase-project-id
```

### 4. Cấu hình Firebase Admin SDK

#### Bước 1: Tải Service Account Key

1. Vào [Firebase Console](https://console.firebase.google.com/)
2. Chọn project của bạn
3. Vào **Project Settings** (biểu tượng bánh răng)
4. Chọn tab **Service accounts**
5. Click **Generate new private key**
6. Tải file JSON về

#### Bước 2: Đặt file vào project

```bash
# Đổi tên và copy file vào thư mục config
cp ~/Downloads/your-project-firebase-adminsdk-xxxxx.json src/config/serviceAccountKey.json
```

**⚠️ LƯU Ý QUAN TRỌNG:**
- File `serviceAccountKey.json` chứa thông tin nhạy cảm
- KHÔNG commit file này lên git
- File đã được thêm vào `.gitignore`

#### Cấu trúc file serviceAccountKey.json:

```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "abc123...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com",
  "client_id": "123456789012345678901",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
}
```

### 5. Cấu hình Email (Gmail)

Để gửi email cảnh báo, bạn cần tạo App Password cho Gmail:

1. Vào [Google Account](https://myaccount.google.com/)
2. Chọn **Security** > **2-Step Verification** (bật nếu chưa có)
3. Chọn **App passwords**
4. Tạo app password mới cho "Mail"
5. Copy password 16 ký tự và dán vào `EMAIL_PASSWORD` trong `.env`

## 🏃 Chạy Server

### Development mode (với auto-reload)

```bash
npm run dev
```

### Production mode

```bash
npm start
```

Server sẽ chạy tại `http://localhost:3000`

## 📡 API Endpoints

### Health Check
```
GET /health
```

### Authentication
```
POST /api/auth/sync     - Sync user với backend (sau khi đăng nhập Firebase)
GET  /api/auth/me       - Lấy thông tin user hiện tại
```

### Profile
```
GET  /api/profile           - Lấy profile và life stats
PUT  /api/profile           - Cập nhật profile
PUT  /api/profile/fcm-token - Cập nhật FCM token
```

### Emergency Contacts
```
GET    /api/contacts     - Lấy danh sách liên hệ khẩn cấp
POST   /api/contacts     - Thêm liên hệ mới
PUT    /api/contacts/:id - Cập nhật liên hệ
DELETE /api/contacts/:id - Xóa liên hệ
```

### Check-in
```
GET  /api/checkin       - Lấy lịch sử check-in
GET  /api/checkin/today - Kiểm tra đã check-in hôm nay chưa
POST /api/checkin       - Thực hiện check-in
GET  /api/checkin/stats - Lấy thống kê check-in
```

### Test Endpoints (chỉ development)
```
POST /api/test/trigger-reminders  - Test gửi reminder
POST /api/test/trigger-emergency  - Test gửi email khẩn cấp
```

## ⏰ Scheduled Jobs

Server tự động chạy các job sau (timezone: Asia/Ho_Chi_Minh):

| Thời gian | Công việc |
|-----------|-----------|
| 8:00 AM   | Gửi push notification nhắc nhở check-in |
| 11:00 AM  | Gửi push notification nhắc nhở lần 2 |
| 12:00 PM  | Kiểm tra và gửi email khẩn cấp (2+ ngày không check-in) |
| 9:00 PM   | Kiểm tra và gửi email khẩn cấp |

## 📁 Cấu trúc thư mục

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js              # Kết nối PostgreSQL
│   │   ├── firebase.js              # Firebase Admin SDK
│   │   ├── email.js                 # Nodemailer config
│   │   ├── serviceAccountKey.json   # Firebase service account (không commit)
│   │   └── serviceAccountKey.example.json
│   ├── database/
│   │   └── schema.sql               # Database schema
│   ├── middleware/
│   │   └── auth.js                  # Xác thực Firebase token
│   ├── models/
│   │   ├── User.js                  # User model
│   │   ├── EmergencyContact.js      # Emergency contact model
│   │   └── CheckIn.js               # Check-in model
│   ├── routes/
│   │   ├── auth.js                  # Auth routes
│   │   ├── profile.js               # Profile routes
│   │   ├── contacts.js              # Contacts routes
│   │   └── checkin.js               # Check-in routes
│   ├── services/
│   │   ├── NotificationService.js   # Push notification & email
│   │   └── SchedulerService.js      # Cron jobs
│   └── index.js                     # Entry point
├── .env.example                     # Environment variables mẫu
├── .gitignore
├── package.json
└── README.md
```

## 🔧 Troubleshooting

### Lỗi kết nối PostgreSQL
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
→ Kiểm tra PostgreSQL đã chạy chưa: `brew services start postgresql`

### Lỗi Firebase Admin SDK
```
Firebase service account key not found
```
→ Kiểm tra file `src/config/serviceAccountKey.json` đã tồn tại

### Lỗi gửi email
```
Email configuration error: Invalid login
```
→ Kiểm tra App Password Gmail đã đúng chưa

### Lỗi CORS
```
Access-Control-Allow-Origin
```
→ Server đã bật CORS cho tất cả origins. Nếu cần giới hạn, chỉnh trong `index.js`

## 📝 License

MIT License
