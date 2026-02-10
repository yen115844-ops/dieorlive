import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';

import '../config/api_config.dart';
import '../models/emergency_contact_model.dart';
import '../services/api_service.dart';

class ContactProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService();

  List<EmergencyContact> _contacts = [];
  bool _isLoading = false;
  String? _error;

  List<EmergencyContact> get contacts => _contacts;
  bool get isLoading => _isLoading;
  String? get error => _error;
  bool get hasContacts => _contacts.isNotEmpty;
  EmergencyContact? get primaryContact =>
      _contacts.firstWhere((c) => c.isPrimary, orElse: () => _contacts.isNotEmpty ? _contacts.first : EmergencyContact(name: '', email: ''));

  /// Safe notify that avoids calling during build phase
  void _safeNotifyListeners() {
    SchedulerBinding.instance.addPostFrameCallback((_) {
      notifyListeners();
    });
  }

  Future<void> loadContacts() async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      final response = await _apiService.get(ApiConfig.contacts);
      _contacts = (response['contacts'] as List)
          .map((c) => EmergencyContact.fromJson(c))
          .toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> addContact(EmergencyContact contact) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      final response = await _apiService.post(
        ApiConfig.contacts,
        body: contact.toJson(),
      );
      final newContact = EmergencyContact.fromJson(response['contact']);
      _contacts.add(newContact);
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> updateContact(int id, EmergencyContact contact) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      final response = await _apiService.put(
        '${ApiConfig.contacts}/$id',
        body: contact.toJson(),
      );
      final updatedContact = EmergencyContact.fromJson(response['contact']);
      final index = _contacts.indexWhere((c) => c.id == id);
      if (index != -1) {
        _contacts[index] = updatedContact;
      }
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }

  Future<void> deleteContact(int id) async {
    _isLoading = true;
    _error = null;
    _safeNotifyListeners();

    try {
      await _apiService.delete('${ApiConfig.contacts}/$id');
      _contacts.removeWhere((c) => c.id == id);
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _isLoading = false;
      _safeNotifyListeners();
    }
  }
}
