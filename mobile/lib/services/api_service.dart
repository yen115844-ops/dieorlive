import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import '../config/api_config.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  Future<String?> _getAuthToken({bool forceRefresh = false}) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return null;
    // Force refresh token để đảm bảo token luôn hợp lệ
    return await user.getIdToken(forceRefresh);
  }

  Future<Map<String, String>> _getHeaders({bool forceRefresh = false}) async {
    final token = await _getAuthToken(forceRefresh: forceRefresh);
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  Future<Map<String, dynamic>> get(String endpoint, {bool forceRefresh = false}) async {
    try {
      final response = await http
          .get(
            Uri.parse('${ApiConfig.baseUrl}$endpoint'),
            headers: await _getHeaders(forceRefresh: forceRefresh),
          )
          .timeout(ApiConfig.timeout);

      return _handleResponse(response);
    } on ApiException catch (e) {
      // Nếu lỗi Invalid token và chưa force refresh, thử lại với force refresh
      if (e.statusCode == 401 && !forceRefresh) {
        return get(endpoint, forceRefresh: true);
      }
      rethrow;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> post(String endpoint, {Map<String, dynamic>? body, bool forceRefresh = false}) async {
    try {
      final response = await http
          .post(
            Uri.parse('${ApiConfig.baseUrl}$endpoint'),
            headers: await _getHeaders(forceRefresh: forceRefresh),
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(ApiConfig.timeout);

      return _handleResponse(response);
    } on ApiException catch (e) {
      // Nếu lỗi Invalid token và chưa force refresh, thử lại với force refresh
      if (e.statusCode == 401 && !forceRefresh) {
        return post(endpoint, body: body, forceRefresh: true);
      }
      rethrow;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> put(String endpoint, {Map<String, dynamic>? body, bool forceRefresh = false}) async {
    try {
      final response = await http
          .put(
            Uri.parse('${ApiConfig.baseUrl}$endpoint'),
            headers: await _getHeaders(forceRefresh: forceRefresh),
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(ApiConfig.timeout);

      return _handleResponse(response);
    } on ApiException catch (e) {
      // Nếu lỗi Invalid token và chưa force refresh, thử lại với force refresh
      if (e.statusCode == 401 && !forceRefresh) {
        return put(endpoint, body: body, forceRefresh: true);
      }
      rethrow;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Future<Map<String, dynamic>> delete(String endpoint, {bool forceRefresh = false}) async {
    try {
      final response = await http
          .delete(
            Uri.parse('${ApiConfig.baseUrl}$endpoint'),
            headers: await _getHeaders(forceRefresh: forceRefresh),
          )
          .timeout(ApiConfig.timeout);

      return _handleResponse(response);
    } on ApiException catch (e) {
      // Nếu lỗi Invalid token và chưa force refresh, thử lại với force refresh
      if (e.statusCode == 401 && !forceRefresh) {
        return delete(endpoint, forceRefresh: true);
      }
      rethrow;
    } catch (e) {
      throw _handleError(e);
    }
  }

  Map<String, dynamic> _handleResponse(http.Response response) {
    // Kiểm tra nếu response là HTML thay vì JSON
    final contentType = response.headers['content-type'] ?? '';
    if (contentType.contains('text/html') || response.body.trim().startsWith('<')) {
      throw ApiException(
        message: 'Server không phản hồi. Vui lòng kiểm tra:\n'
            '1. Backend server đã chạy chưa (npm run dev)\n'
            '2. URL đúng chưa: ${ApiConfig.baseUrl}',
        statusCode: response.statusCode,
      );
    }

    try {
      final data = jsonDecode(response.body) as Map<String, dynamic>;

      if (response.statusCode >= 200 && response.statusCode < 300) {
        return data;
      }

      throw ApiException(
        message: data['error'] ?? 'Unknown error',
        statusCode: response.statusCode,
      );
    } catch (e) {
      if (e is ApiException) rethrow;
      throw ApiException(
        message: 'Lỗi parse JSON: ${e.toString()}\nResponse: ${response.body.substring(0, 100)}...',
        statusCode: response.statusCode,
      );
    }
  }

  Exception _handleError(dynamic error) {
    if (error is ApiException) return error;
    return ApiException(message: error.toString());
  }
}

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  ApiException({required this.message, this.statusCode});

  @override
  String toString() => message;
}
