import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';

import '../config/api_config.dart';
import '../models/checkin_model.dart';
import '../models/user_model.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/notification_service.dart';
import '../services/widget_service.dart';

class AuthProvider extends ChangeNotifier {
  final AuthService _authService = AuthService();
  final ApiService _apiService = ApiService();
  final NotificationService _notificationService = NotificationService();

  UserModel? _user;
  LifeStats? _lifeStats;
  CheckInStats? _checkInStats;
  bool _isLoading = false;
  String? _error;
  bool _checkedInToday = false;

  UserModel? get user => _user;
  LifeStats? get lifeStats => _lifeStats;
  CheckInStats? get checkInStats => _checkInStats;
  bool get isLoading => _isLoading;
  String? get error => _error;
  bool get isLoggedIn => _authService.currentUser != null;
  bool get isProfileComplete => _user?.isProfileComplete ?? false;
  bool get checkedInToday => _checkedInToday;

  Stream<User?> get authStateChanges => _authService.authStateChanges;

  /// Safe notify that avoids calling during build phase
  void _safeNotifyListeners() {
    SchedulerBinding.instance.addPostFrameCallback((_) {
      notifyListeners();
    });
  }

  Future<void> signUp({required String email, required String password}) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      await _authService.signUp(email: email, password: password);
      await syncUser();
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> signIn({required String email, required String password}) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      await _authService.signIn(email: email, password: password);
      await syncUser();
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> signOut() async {
    await _authService.signOut();
    _user = null;
    _lifeStats = null;
    _checkInStats = null;
    _checkedInToday = false;
    _safeNotifyListeners();
  }

  Future<void> resetPassword(String email) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      await _authService.resetPassword(email);
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> syncUser() async {
    try {
      final fcmToken = _notificationService.fcmToken;
      _user = await _authService.syncWithBackend(fcmToken: fcmToken);
      await loadProfile();
      await loadCheckInStatus();

      // Update FCM token after successful login/sync
      await _notificationService.updateFcmTokenAfterLogin();
      await updateHomeWidget(this);
    } catch (e) {
      print('Error syncing user: $e');
    }
  }

  Future<void> loadProfile() async {
    try {
      final response = await _apiService.get(ApiConfig.profile);
      _user = UserModel.fromJson(response['user']);
      if (response['life_stats'] != null) {
        _lifeStats = LifeStats.fromJson(response['life_stats']);
      }
      _safeNotifyListeners();
      await updateHomeWidget(this);
    } catch (e) {
      print('Error loading profile: $e');
    }
  }

  Future<void> updateProfile({
    String? fullName,
    String? gender,
    DateTime? dateOfBirth,
    String? phone,
  }) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      final response = await _apiService.put(
        ApiConfig.profile,
        body: {
          if (fullName != null) 'full_name': fullName,
          if (gender != null) 'gender': gender,
          if (dateOfBirth != null)
            'date_of_birth': dateOfBirth.toIso8601String().split('T')[0],
          if (phone != null) 'phone': phone,
        },
      );
      _user = UserModel.fromJson(response['user']);
      if (response['life_stats'] != null) {
        _lifeStats = LifeStats.fromJson(response['life_stats']);
      }
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> loadCheckInStatus() async {
    try {
      final response = await _apiService.get(ApiConfig.checkInToday);
      _checkedInToday = response['checked_in_today'] ?? false;
      if (response['stats'] != null) {
        _checkInStats = CheckInStats.fromJson(response['stats']);
      }
      _safeNotifyListeners();
      await updateHomeWidget(this);
    } catch (e) {
      print('Error loading check-in status: $e');
    }
  }

  Future<bool> checkIn({String? note}) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      final response = await _apiService.post(
        ApiConfig.checkIn,
        body: {if (note != null) 'note': note},
      );
      _checkedInToday = true;
      if (response['stats'] != null) {
        _checkInStats = CheckInStats.fromJson(response['stats']);
      }
      _safeNotifyListeners();
      await updateHomeWidget(this);
      return true;
    } catch (e) {
      _error = e.toString();
      return false;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> deleteAccount() async {
    if (_user == null) return;

    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      await _apiService.delete('/users/${_user!.id}');
      await signOut();
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }
}
