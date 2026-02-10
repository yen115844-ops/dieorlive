import 'package:home_widget/home_widget.dart';

import '../providers/auth_provider.dart';

/// Keys dùng chung giữa Flutter và native (Android SharedPreferences / iOS UserDefaults).
class WidgetKeys {
  static const checkedInToday = 'checked_in_today';
  static const streak = 'streak';
  static const totalCheckIns = 'total_check_ins';
  static const userName = 'user_name';
  static const daysLived = 'days_lived';
}

/// Tên widget để gọi [HomeWidget.updateWidget].
class WidgetNames {
  static const android = 'DieOrLiveWidgetProvider';
  static const ios = 'DieOrLiveWidget';
}

/// Đồng bộ dữ liệu từ [AuthProvider] sang Home Widget và ép widget reload.
Future<void> updateHomeWidget(AuthProvider authProvider) async {
  try {
    await HomeWidget.saveWidgetData<bool>(
      WidgetKeys.checkedInToday,
      authProvider.checkedInToday,
    );
    await HomeWidget.saveWidgetData<int>(
      WidgetKeys.streak,
      authProvider.checkInStats?.streak ?? 0,
    );
    await HomeWidget.saveWidgetData<int>(
      WidgetKeys.totalCheckIns,
      authProvider.checkInStats?.totalCheckIns ?? 0,
    );
    await HomeWidget.saveWidgetData<String>(
      WidgetKeys.userName,
      authProvider.user?.fullName ?? '',
    );
    await HomeWidget.saveWidgetData<int>(
      WidgetKeys.daysLived,
      authProvider.lifeStats?.daysLived ?? 0,
    );
    await HomeWidget.updateWidget(
      name: WidgetNames.android,
      androidName: WidgetNames.android,
      iOSName: WidgetNames.ios,
    );
  } catch (e) {
    // Widget không bắt buộc; chỉ log, không làm fail app.
    assert(() {
      print('WidgetService.updateHomeWidget error: $e');
      return true;
    }());
  }
}
