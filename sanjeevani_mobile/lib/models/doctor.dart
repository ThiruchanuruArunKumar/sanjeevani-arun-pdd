class DoctorModel {
  final int id;
  final int? userId;
  final String fullName;
  final String phone;
  final String qualification;
  final String specialization;
  final int experience;
  final int? departmentId;
  final String? departmentName;
  final int busySlotCount;
  final int busyDateCount;

  DoctorModel({
    required this.id,
    this.userId,
    required this.fullName,
    required this.phone,
    required this.qualification,
    required this.specialization,
    required this.experience,
    this.departmentId,
    this.departmentName,
    this.busySlotCount = 0,
    this.busyDateCount = 0,
  });

  factory DoctorModel.fromJson(Map<String, dynamic> json) {
    return DoctorModel(
      id: json['id'] is int
          ? json['id']
          : (json['id'] != null ? (int.tryParse(json['id'].toString()) ?? 0) : 0),
      userId: json['user_id'] != null
          ? (json['user_id'] is int ? json['user_id'] : int.tryParse(json['user_id'].toString()))
          : null,
      fullName: json['full_name'] ?? 'Unknown Doctor',
      phone: json['phone'] ?? '',
      qualification: json['qualification'] ?? '',
      specialization: json['specialization'] ?? '',
      experience: json['experience'] is int
          ? json['experience']
          : (json['experience'] != null ? (int.tryParse(json['experience'].toString()) ?? 0) : 0),
      departmentId: json['department_id'] != null
          ? (json['department_id'] is int ? json['department_id'] : int.tryParse(json['department_id'].toString()))
          : null,
      departmentName: json['department_name']?.toString(),
      busySlotCount: json['busy_slot_count'] != null
          ? (json['busy_slot_count'] is int ? json['busy_slot_count'] : (int.tryParse(json['busy_slot_count'].toString()) ?? 0))
          : 0,
      busyDateCount: json['busy_date_count'] != null
          ? (json['busy_date_count'] is int ? json['busy_date_count'] : (int.tryParse(json['busy_date_count'].toString()) ?? 0))
          : 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'full_name': fullName,
      'phone': phone,
      'qualification': qualification,
      'specialization': specialization,
      'experience': experience,
      'department_id': departmentId,
      'department_name': departmentName,
      'busy_slot_count': busySlotCount,
      'busy_date_count': busyDateCount,
    };
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DoctorModel && runtimeType == other.runtimeType && id == other.id;

  @override
  int get hashCode => id.hashCode;
}
