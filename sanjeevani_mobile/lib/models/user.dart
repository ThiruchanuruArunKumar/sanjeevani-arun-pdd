import 'patient.dart';
import 'doctor.dart';

class UserModel {
  final int id;
  final String email;
  final String role; // 'ADMIN', 'DOCTOR', 'PATIENT'
  final String status; // 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'
  final PatientModel? patientProfile;
  final DoctorModel? doctorProfile;

  UserModel({
    required this.id,
    required this.email,
    required this.role,
    required this.status,
    this.patientProfile,
    this.doctorProfile,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    PatientModel? pProfile;
    DoctorModel? dProfile;

    final role = json['role'] as String? ?? 'PATIENT';
    final profile = json['profile'] ?? json['patientDetails'] ?? json['doctorDetails'];

    if (profile != null && profile is Map<String, dynamic>) {
      if (role == 'PATIENT') {
        pProfile = PatientModel.fromJson(profile);
      } else if (role == 'DOCTOR') {
        dProfile = DoctorModel.fromJson(profile);
      }
    }

    return UserModel(
      id: json['id'] is int ? json['id'] : int.parse(json['id'].toString()),
      email: json['email'] ?? '',
      role: role,
      status: json['status'] ?? 'PENDING',
      patientProfile: pProfile,
      doctorProfile: dProfile,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'role': role,
      'status': status,
      'patientProfile': patientProfile?.toJson(),
      'doctorProfile': doctorProfile?.toJson(),
    };
  }

  String get displayName {
    if (role == 'PATIENT' && patientProfile != null) {
      return patientProfile!.fullName;
    } else if (role == 'DOCTOR' && doctorProfile != null) {
      return 'Dr. ${doctorProfile!.fullName}';
    } else if (role == 'ADMIN') {
      return 'Hospital Administrator';
    }
    return email;
  }
}
