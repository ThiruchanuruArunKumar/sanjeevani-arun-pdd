import 'prescription_item.dart';

class PrescriptionModel {
  final int id;
  final int medicalRecordId;
  final int patientId;
  final String? patientName;
  final String? patientIdStr;
  final int doctorId;
  final String? doctorName;
  final int appointmentId;
  final String status; // 'PENDING_ADMIN_APPROVAL', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED'
  final String? adminNotes;
  final String? diagnosis;
  final String? consultationDate;
  final String createdAt;
  final List<PrescriptionItemModel> items;

  PrescriptionModel({
    required this.id,
    required this.medicalRecordId,
    required this.patientId,
    this.patientName,
    this.patientIdStr,
    required this.doctorId,
    this.doctorName,
    required this.appointmentId,
    required this.status,
    this.adminNotes,
    this.diagnosis,
    this.consultationDate,
    required this.createdAt,
    this.items = const [],
  });

  factory PrescriptionModel.fromJson(Map<String, dynamic> json, {List<PrescriptionItemModel>? itemsList}) {
    return PrescriptionModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      medicalRecordId: json['medical_record_id'] is int
          ? json['medical_record_id']
          : int.parse(json['medical_record_id'].toString()),
      patientId: json['patient_id'] is int ? json['patient_id'] : int.parse(json['patient_id'].toString()),
      patientName: json['patient_name'],
      patientIdStr: json['patient_id_str'],
      doctorId: json['doctor_id'] is int ? json['doctor_id'] : int.parse(json['doctor_id'].toString()),
      doctorName: json['doctor_name'],
      appointmentId: json['appointment_id'] is int
          ? json['appointment_id']
          : int.parse(json['appointment_id'].toString()),
      status: json['status'] ?? 'PENDING_ADMIN_APPROVAL',
      adminNotes: json['admin_notes'],
      diagnosis: json['diagnosis'],
      consultationDate: json['consultation_date'],
      createdAt: json['created_at'] ?? '',
      items: itemsList ?? [],
    );
  }
}
