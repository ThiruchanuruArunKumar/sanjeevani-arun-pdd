class PatientModel {
  final int id;
  final int userId;
  final String patientId;
  final String fullName;
  final String dob;
  final String gender;
  final String phone;
  final String? address;
  final String? emergencyContact;
  final String? bloodGroup;

  PatientModel({
    required this.id,
    required this.userId,
    required this.patientId,
    required this.fullName,
    required this.dob,
    required this.gender,
    required this.phone,
    this.address,
    this.emergencyContact,
    this.bloodGroup,
  });

  factory PatientModel.fromJson(Map<String, dynamic> json) {
    return PatientModel(
      id: json['id'] is int
          ? json['id']
          : (json['id'] != null ? (int.tryParse(json['id'].toString()) ?? 0) : 0),
      userId: json['user_id'] != null
          ? (json['user_id'] is int ? json['user_id'] : (int.tryParse(json['user_id'].toString()) ?? 0))
          : 0,
      patientId: json['patient_id']?.toString() ?? '',
      fullName: json['full_name']?.toString() ?? 'Unknown Patient',
      dob: json['dob']?.toString() ?? '',
      gender: json['gender']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      address: json['address']?.toString(),
      emergencyContact: json['emergency_contact']?.toString(),
      bloodGroup: json['blood_group']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'patient_id': patientId,
      'full_name': fullName,
      'dob': dob,
      'gender': gender,
      'phone': phone,
      'address': address,
      'emergency_contact': emergencyContact,
      'blood_group': bloodGroup,
    };
  }
}
