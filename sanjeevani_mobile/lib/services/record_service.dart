import '../config/api_config.dart';
import '../models/medical_record.dart';
import '../models/prescription.dart';
import '../models/prescription_item.dart';
import 'api_service.dart';

class RecordService {
  static Future<Map<String, dynamic>> createConsultation({
    required int appointmentId,
    required String diagnosis,
    required String symptoms,
    String? clinicalNotes,
    String? tests,
    String? followUpInstructions,
    String? followUpDate,
    required List<PrescriptionItemModel> prescriptionItems,
  }) async {
    final body = {
      'appointmentId': appointmentId,
      'diagnosis': diagnosis,
      'symptoms': symptoms,
      'clinicalNotes': clinicalNotes ?? '',
      'tests': tests ?? '',
      'followUpInstructions': followUpInstructions ?? '',
      'followUpDate': followUpDate,
      'prescriptionItems': prescriptionItems.map((item) => item.toJson()).toList(),
    };

    final response = await ApiService.post(ApiConfig.consultations, body, requireAuth: true);
    return response as Map<String, dynamic>;
  }

  static Future<List<MedicalRecordModel>> getMedicalRecords({int? patientId}) async {
    String url = ApiConfig.medicalRecords;
    if (patientId != null) url += '?patientId=$patientId';

    final response = await ApiService.get(url, requireAuth: true);
    final list = response as List<dynamic>;
    return list.map((item) => MedicalRecordModel.fromJson(item as Map<String, dynamic>)).toList();
  }

  static Future<MedicalRecordModel> getMedicalRecordDetail(int id) async {
    final response = await ApiService.get(ApiConfig.medicalRecordDetail(id), requireAuth: true);
    final resMap = response as Map<String, dynamic>;

    final recordJson = resMap['record'] as Map<String, dynamic>;
    final prescJson = resMap['prescription'] as Map<String, dynamic>?;
    final itemsListJson = (resMap['prescriptionItems'] as List<dynamic>?)
            ?.map((i) => PrescriptionItemModel.fromJson(i as Map<String, dynamic>))
            .toList() ??
        [];

    PrescriptionModel? prescription;
    if (prescJson != null) {
      prescription = PrescriptionModel.fromJson(prescJson, itemsList: itemsListJson);
    }

    return MedicalRecordModel.fromJson(recordJson, prescription: prescription, items: itemsListJson);
  }

  static Future<List<PrescriptionModel>> getPrescriptions({int? patientId}) async {
    String url = ApiConfig.prescriptions;
    if (patientId != null) url += '?patientId=$patientId';

    final response = await ApiService.get(url, requireAuth: true);
    final list = response as List<dynamic>;
    return list.map((item) => PrescriptionModel.fromJson(item as Map<String, dynamic>)).toList();
  }

  static Future<void> approvePrescription(int id, {required String action, String? adminNotes}) async {
    await ApiService.patch(
      ApiConfig.approvePrescription(id),
      {
        'action': action, // 'APPROVED' or 'REJECTED'
        'adminNotes': adminNotes ?? '',
      },
      requireAuth: true,
    );
  }
}
