import '../config/api_config.dart';
import '../models/department.dart';
import '../models/doctor.dart';
import 'api_service.dart';

class DepartmentService {
  static Future<List<DepartmentModel>> getDepartments() async {
    final response = await ApiService.get(ApiConfig.departments, requireAuth: false);
    final list = response as List<dynamic>;
    return list.map((item) => DepartmentModel.fromJson(item as Map<String, dynamic>)).toList();
  }

  static Future<List<DoctorModel>> getDoctorsInDepartment(
    int departmentId, {
    String? date,
    String? time,
  }) async {
    String url = ApiConfig.doctorsInDepartment(departmentId);
    final queryParams = <String>[];
    if (date != null && date.isNotEmpty) queryParams.add('date=$date');
    if (time != null && time.isNotEmpty) queryParams.add('time=$time');

    if (queryParams.isNotEmpty) {
      url += '?${queryParams.join('&')}';
    }

    final response = await ApiService.get(url, requireAuth: false);
    final list = response as List<dynamic>;
    return list.map((item) => DoctorModel.fromJson(item as Map<String, dynamic>)).toList();
  }
}
