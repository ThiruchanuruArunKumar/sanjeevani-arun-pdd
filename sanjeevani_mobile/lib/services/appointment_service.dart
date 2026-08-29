import '../config/api_config.dart';
import '../models/appointment.dart';
import 'api_service.dart';

class AppointmentService {
  static Future<Map<String, dynamic>> requestAppointment({
    required String symptoms,
    String? condition,
    required String severity,
    String? description,
    required String preferredDate,
    required String preferredTime,
    String? sufferingDays,
  }) async {
    final response = await ApiService.post(
      ApiConfig.appointments,
      {
        'symptoms': symptoms,
        'condition': condition ?? symptoms,
        'severity': severity,
        'description': description ?? '',
        'preferredDate': preferredDate,
        'preferredTime': preferredTime,
        if (sufferingDays != null) 'sufferingDays': sufferingDays,
      },
      requireAuth: true,
    );
    if (response is Map<String, dynamic>) {
      return response;
    }
    return {};
  }

  static Future<Map<String, dynamic>> requestSosAppointment({
    required String symptoms,
    required int departmentId,
    int? doctorId,
  }) async {
    final response = await ApiService.post(
      ApiConfig.sosAppointment,
      {
        'symptoms': symptoms,
        'departmentId': departmentId,
        if (doctorId != null) 'doctorId': doctorId,
      },
      requireAuth: true,
    );
    if (response is Map<String, dynamic>) {
      return response;
    }
    return {};
  }

  static Future<List<AppointmentModel>> getAppointments() async {
    try {
      final response = await ApiService.get(ApiConfig.appointments, requireAuth: true);
      if (response is List) {
        return response
            .whereType<Map<String, dynamic>>()
            .map((item) => AppointmentModel.fromJson(item))
            .toList();
      }
      return [];
    } catch (e) {
      print("Error fetching appointments: $e");
      return [];
    }
  }

  static Future<Map<String, dynamic>> getAppointmentDetail(int id) async {
    try {
      final response = await ApiService.get(ApiConfig.appointmentDetail(id), requireAuth: true);
      if (response is Map<String, dynamic> && response.containsKey('appointment')) {
        final appt = AppointmentModel.fromJson(response['appointment']);
        final historyList = (response['history'] as List<dynamic>?)
                ?.whereType<Map<String, dynamic>>()
                .map((h) => StatusHistoryModel.fromJson(h))
                .toList() ??
            [];
        final medicalRecordId = response['medicalRecordId'];

        return {
          'appointment': appt,
          'history': historyList,
          'medicalRecordId': medicalRecordId,
        };
      }
    } catch (e) {
      print("Error fetching appointment detail: $e");
    }
    return {};
  }

  static Future<void> cancelAppointment(int id, {String? reason}) async {
    await ApiService.patch(
      ApiConfig.cancelAppointment(id),
      {'reason': reason ?? 'Cancelled by user'},
      requireAuth: true,
    );
  }

  static Future<void> assignAppointment(int id, {required int departmentId, required int doctorId, String? comment}) async {
    await ApiService.post(
      ApiConfig.assignAppointment(id),
      {
        'departmentId': departmentId,
        'doctorId': doctorId,
        'comment': comment ?? 'Assigned by Administrator',
      },
      requireAuth: true,
    );
  }

  static Future<void> respondToAssignment(
    int id, {
    required String action, // 'ACCEPT' or 'REJECT'
    String? scheduledDate,
    String? scheduledTime,
    String? meetingInstructions,
    String? comment,
  }) async {
    await ApiService.post(
      ApiConfig.respondAppointment(id),
      {
        'action': action,
        if (scheduledDate != null) 'scheduledDate': scheduledDate,
        if (scheduledTime != null) 'scheduledTime': scheduledTime,
        if (meetingInstructions != null) 'meetingInstructions': meetingInstructions,
        if (comment != null) 'comment': comment,
      },
      requireAuth: true,
    );
  }
}
