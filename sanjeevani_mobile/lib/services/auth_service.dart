import '../config/api_config.dart';
import '../models/user.dart';
import 'api_service.dart';

class AuthService {
  static Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await ApiService.post(
      ApiConfig.login,
      {
        'email': email.trim(),
        'password': password,
      },
      requireAuth: false,
    );
    return response as Map<String, dynamic>;
  }

  static Future<Map<String, dynamic>> registerPatient({
    required String email,
    required String password,
    required String fullName,
    required String dob,
    required String gender,
    required String phone,
    required String address,
    required String emergencyContact,
    required String bloodGroup,
  }) async {
    final response = await ApiService.post(
      ApiConfig.registerPatient,
      {
        'email': email.trim(),
        'password': password,
        'fullName': fullName,
        'dob': dob,
        'gender': gender,
        'phone': phone,
        'address': address,
        'emergencyContact': emergencyContact,
        'bloodGroup': bloodGroup,
      },
      requireAuth: false,
    );
    return response as Map<String, dynamic>;
  }

  static Future<Map<String, dynamic>> registerDoctor({
    required String email,
    required String password,
    required String fullName,
    required String phone,
    required String qualification,
    required String specialization,
    required int experience,
    int? preferredDepartmentId,
  }) async {
    final response = await ApiService.post(
      ApiConfig.registerDoctor,
      {
        'email': email.trim(),
        'password': password,
        'fullName': fullName,
        'phone': phone,
        'qualification': qualification,
        'specialization': specialization,
        'experience': experience,
        'preferredDepartmentId': preferredDepartmentId,
      },
      requireAuth: false,
    );
    return response as Map<String, dynamic>;
  }

  static Future<UserModel> getMe() async {
    final response = await ApiService.get(ApiConfig.me, requireAuth: true);
    return UserModel.fromJson(response as Map<String, dynamic>);
  }

  static Future<UserModel> updateProfile(Map<String, dynamic> body) async {
    final response = await ApiService.put(ApiConfig.updateProfile, body, requireAuth: true);
    final userJson = (response as Map<String, dynamic>)['user'];
    return UserModel.fromJson(userJson);
  }
}
