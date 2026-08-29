import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import '../utils/storage_service.dart';

class FamilyService {
  static Future<Map<String, String>> _getHeaders() async {
    final token = await StorageService.getToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  static Future<List<dynamic>> searchPatients(String query) async {
    try {
      final headers = await _getHeaders();
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/family/search?query=${Uri.encodeComponent(query)}'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final decoded = jsonDecode(response.body);
        if (decoded is List) {
          return decoded;
        }
      }
      return [];
    } catch (e) {
      print("Error in searchPatients: $e");
      return [];
    }
  }

  static Future<void> sendConnectionRequest(int targetPatientId) async {
    final headers = await _getHeaders();
    final response = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/family/requests'),
      headers: headers,
      body: jsonEncode({'targetPatientId': targetPatientId}),
    );

    if (response.statusCode != 201) {
      dynamic error;
      try {
        error = jsonDecode(response.body);
      } catch (_) {}
      throw Exception(error is Map ? error['message'] ?? 'Failed to send family request' : 'Failed to send family request');
    }
  }

  static Future<Map<String, dynamic>> getConnections() async {
    try {
      final headers = await _getHeaders();
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/family/connections'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final decoded = jsonDecode(response.body);
        if (decoded is Map<String, dynamic>) {
          return decoded;
        }
      }
    } catch (e) {
      print("Error in getConnections: $e");
    }
    return {};
  }

  static Future<void> respondToRequest(int connectionId, String action) async {
    final headers = await _getHeaders();
    final response = await http.patch(
      Uri.parse('${ApiConfig.baseUrl}/family/requests/$connectionId'),
      headers: headers,
      body: jsonEncode({'action': action}),
    );

    if (response.statusCode != 200) {
      dynamic error;
      try {
        error = jsonDecode(response.body);
      } catch (_) {}
      throw Exception(error is Map ? error['message'] ?? 'Failed to respond to request' : 'Failed to respond to request');
    }
  }

  static Future<void> updatePermissions({
    required int connectionId,
    required bool sharePrescriptions,
    required bool shareHistory,
    required bool shareSensitive,
  }) async {
    final headers = await _getHeaders();
    final response = await http.patch(
      Uri.parse('${ApiConfig.baseUrl}/family/permissions/$connectionId'),
      headers: headers,
      body: jsonEncode({
        'sharePrescriptions': sharePrescriptions,
        'shareHistory': shareHistory,
        'shareSensitive': shareSensitive,
      }),
    );

    if (response.statusCode != 200) {
      dynamic error;
      try {
        error = jsonDecode(response.body);
      } catch (_) {}
      throw Exception(error is Map ? error['message'] ?? 'Failed to update permissions' : 'Failed to update permissions');
    }
  }
}
