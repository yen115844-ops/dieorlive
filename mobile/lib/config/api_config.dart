class ApiConfig {
  // Change this to your backend URL
  // Uncomment the appropriate URL based on your device:

  // For iOS simulator:
  // static const String baseUrl =
  //     'https://dieorlive-backend.trancongtien.io.vn/api';

  // For Android emulator:
  static const String baseUrl = 'http://localhost:3002/api';

  // For physical device (use your machine's IP):
  // static const String baseUrl = 'http://192.168.1.29:3000/api';

  static const Duration timeout = Duration(seconds: 30);

  // Endpoints
  static const String authSync = '/auth/sync';
  static const String authMe = '/auth/me';
  static const String profile = '/profile';
  static const String fcmToken = '/profile/fcm-token';
  static const String contacts = '/contacts';
  static const String checkIn = '/checkin';
  static const String checkInToday = '/checkin/today';
  static const String checkInStats = '/checkin/stats';
}

class AppConfig {
  static const String appName = 'Die or Live';
  static const String appVersion = '1.0.0';

  // Reminder times (for display purposes)
  static const List<String> defaultReminderTimes = ['08:00', '11:00'];

  // Days without check-in before sending emergency email
  static const int emergencyAlertDays = 2;
}
