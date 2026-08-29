class StatusHistoryModel {
  final int id;
  final int appointmentId;
  final String? previousStatus;
  final String newStatus;
  final String? comment;
  final String? changerRole;
  final String? changerTitle;
  final String createdAt;

  StatusHistoryModel({
    required this.id,
    required this.appointmentId,
    this.previousStatus,
    required this.newStatus,
    this.comment,
    this.changerRole,
    this.changerTitle,
    required this.createdAt,
  });

  factory StatusHistoryModel.fromJson(Map<String, dynamic> json) {
    return StatusHistoryModel(
      id: json['id'] is int
          ? json['id']
          : (json['id'] != null ? (int.tryParse(json['id'].toString()) ?? 0) : 0),
      appointmentId: json['appointment_id'] is int
          ? json['appointment_id']
          : (json['appointment_id'] != null ? (int.tryParse(json['appointment_id'].toString()) ?? 0) : 0),
      previousStatus: json['previous_status']?.toString(),
      newStatus: json['new_status']?.toString() ?? '',
      comment: json['comment']?.toString(),
      changerRole: json['changer_role']?.toString(),
      changerTitle: json['changer_title']?.toString(),
      createdAt: json['created_at']?.toString() ?? '',
    );
  }
}

class AppointmentModel {
  final int id;
  final int patientId;
  final String? patientName;
  final String? patientIdStr;
  final String? symptoms;
  final String? condition;
  final String severity; // 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  final String? description;
  final String preferredDate;
  final String preferredTime;
  final int? departmentId;
  final String? departmentName;
  final int? doctorId;
  final String? doctorName;
  final String status;
  final String? scheduledDate;
  final String? scheduledTime;
  final String? meetingInstructions;
  final String? cancelReason;
  final String? sufferingDays;
  final String? gender;
  final String? dob;
  final String? phone;
  final String? bloodGroup;
  final String createdAt;

  AppointmentModel({
    required this.id,
    required this.patientId,
    this.patientName,
    this.patientIdStr,
    this.symptoms,
    this.condition,
    required this.severity,
    this.description,
    required this.preferredDate,
    required this.preferredTime,
    this.departmentId,
    this.departmentName,
    this.doctorId,
    this.doctorName,
    required this.status,
    this.scheduledDate,
    this.scheduledTime,
    this.meetingInstructions,
    this.cancelReason,
    this.sufferingDays,
    this.gender,
    this.dob,
    this.phone,
    this.bloodGroup,
    required this.createdAt,
  });

  factory AppointmentModel.fromJson(Map<String, dynamic> json) {
    return AppointmentModel(
      id: json['id'] is int
          ? json['id']
          : (json['id'] != null ? (int.tryParse(json['id'].toString()) ?? 0) : 0),
      patientId: json['patient_id'] is int
          ? json['patient_id']
          : (json['patient_id'] != null ? (int.tryParse(json['patient_id'].toString()) ?? 0) : 0),
      patientName: json['patient_name']?.toString(),
      patientIdStr: json['patient_id_str']?.toString(),
      symptoms: json['symptoms']?.toString(),
      condition: json['condition']?.toString(),
      severity: json['severity']?.toString() ?? 'LOW',
      description: json['description']?.toString(),
      preferredDate: json['preferred_date']?.toString() ?? '',
      preferredTime: json['preferred_time']?.toString() ?? '',
      departmentId: json['department_id'] != null
          ? (json['department_id'] is int ? json['department_id'] : int.tryParse(json['department_id'].toString()))
          : null,
      departmentName: json['department_name']?.toString(),
      doctorId: json['doctor_id'] != null
          ? (json['doctor_id'] is int ? json['doctor_id'] : int.tryParse(json['doctor_id'].toString()))
          : null,
      doctorName: json['doctor_name']?.toString(),
      status: json['status']?.toString() ?? 'SUBMITTED_TO_ADMIN',
      scheduledDate: json['scheduled_date']?.toString(),
      scheduledTime: json['scheduled_time']?.toString(),
      meetingInstructions: json['meeting_instructions']?.toString(),
      cancelReason: json['cancel_reason']?.toString(),
      sufferingDays: (json['suffering_days'] ?? json['sufferingDays'])?.toString(),
      gender: json['gender']?.toString(),
      dob: json['dob']?.toString(),
      phone: json['phone']?.toString(),
      bloodGroup: json['blood_group']?.toString(),
      createdAt: json['created_at']?.toString() ?? '',
    );
  }

  // Returns scheduled date if set, otherwise preferred date
  String get effectiveDate => (scheduledDate != null && scheduledDate!.isNotEmpty) ? scheduledDate! : preferredDate;

  // Returns scheduled time if set, otherwise preferred time
  String get effectiveTime => (scheduledTime != null && scheduledTime!.isNotEmpty) ? scheduledTime! : preferredTime;
}
