import 'prescription.dart';
import 'prescription_item.dart';

class MedicalRecordModel {
  final int id;
  final int patientId;
  final String? patientName;
  final String? patientIdStr;
  final int doctorId;
  final String? doctorName;
  final int departmentId;
  final String? departmentName;
  final int appointmentId;
  final String diagnosis;
  final String symptoms;
  final String? clinicalNotes;
  final String? tests;
  final String? followUpInstructions;
  final String? followUpDate;
  final String createdAt;
  final PrescriptionModel? prescription;
  final List<PrescriptionItemModel> prescriptionItems;

  MedicalRecordModel({
    required this.id,
    required this.patientId,
    this.patientName,
    this.patientIdStr,
    required this.doctorId,
    this.doctorName,
    required this.departmentId,
    this.departmentName,
    required this.appointmentId,
    required this.diagnosis,
    required this.symptoms,
    this.clinicalNotes,
    this.tests,
    this.followUpInstructions,
    this.followUpDate,
    required this.createdAt,
    this.prescription,
    this.prescriptionItems = const [],
  });

  factory MedicalRecordModel.fromJson(
    Map<String, dynamic> json, {
    PrescriptionModel? prescription,
    List<PrescriptionItemModel>? items,
  }) {
    return MedicalRecordModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      patientId: json['patient_id'] is int ? json['patient_id'] : int.parse(json['patient_id'].toString()),
      patientName: json['patient_name'],
      patientIdStr: json['patient_id_str'],
      doctorId: json['doctor_id'] is int ? json['doctor_id'] : int.parse(json['doctor_id'].toString()),
      doctorName: json['doctor_name'],
      departmentId: json['department_id'] is int
          ? json['department_id']
          : int.parse(json['department_id'].toString()),
      departmentName: json['department_name'],
      appointmentId: json['appointment_id'] is int
          ? json['appointment_id']
          : int.parse(json['appointment_id'].toString()),
      diagnosis: json['diagnosis'] ?? '',
      symptoms: json['symptoms'] ?? '',
      clinicalNotes: json['clinical_notes'],
      tests: json['tests'],
      followUpInstructions: json['follow_up_instructions'],
      followUpDate: json['follow_up_date'],
      createdAt: json['created_at'] ?? '',
      prescription: prescription,
      prescriptionItems: items ?? [],
    );
  }
}
