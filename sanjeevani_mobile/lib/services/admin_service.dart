import '../config/api_config.dart';
import 'api_service.dart';

class AdminService {
  static Future<List<dynamic>> getPatients() async {
    final response = await ApiService.get(ApiConfig.adminPatients, requireAuth: true);
    return response as List<dynamic>;
  }

  static Future<List<dynamic>> getDoctors() async {
    final response = await ApiService.get(ApiConfig.adminDoctors, requireAuth: true);
    return response as List<dynamic>;
  }

  static Future<void> updatePatientStatus(int patientId, String status) async {
    await ApiService.patch(
      ApiConfig.approvePatient(patientId),
      {'status': status}, // 'APPROVED', 'REJECTED', 'SUSPENDED'
      requireAuth: true,
    );
  }

  static Future<void> updateDoctorStatus(int doctorId, String status, {int? departmentId}) async {
    await ApiService.patch(
      ApiConfig.approveDoctor(doctorId),
      {
        'status': status,
        if (departmentId != null) 'departmentId': departmentId,
      },
      requireAuth: true,
    );
  }
}
