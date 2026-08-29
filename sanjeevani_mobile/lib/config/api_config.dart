class ApiConfig {
  // Default Base URL for Android Emulator is 10.0.2.2
  // For web/desktop development or real device, change this accordingly.
  static String get baseUrl {
    // Production live backend hosted on Render
    return 'https://sanjeevani-backend-keei.onrender.com/api';
  }

  // Auth Routes
  static String get login => '$baseUrl/auth/login';
  static String get registerPatient => '$baseUrl/auth/register/patient';
  static String get registerDoctor => '$baseUrl/auth/register/doctor';
  static String get me => '$baseUrl/auth/me';
  static String get updateProfile => '$baseUrl/auth/profile';

  // Department Routes
  static String get departments => '$baseUrl/departments';
  static String doctorsInDepartment(int deptId) => '$baseUrl/departments/$deptId/doctors';

  // Appointment Routes
  static String get appointments => '$baseUrl/appointments';
  static String get sosAppointment => '$baseUrl/appointments/sos';
  static String appointmentDetail(int id) => '$baseUrl/appointments/$id';
  static String cancelAppointment(int id) => '$baseUrl/appointments/$id/cancel';
  static String assignAppointment(int id) => '$baseUrl/appointments/$id/assign';
  static String respondAppointment(int id) => '$baseUrl/appointments/$id/respond';

  // Record & Prescription Routes
  static String get consultations => '$baseUrl/records/consultations';
  static String get medicalRecords => '$baseUrl/records/medical-records';
  static String medicalRecordDetail(int id) => '$baseUrl/records/medical-records/$id';
  static String get prescriptions => '$baseUrl/records/prescriptions';
  static String approvePrescription(int id) => '$baseUrl/records/prescriptions/$id/approve';

  // Admin Routes
  static String get adminPatients => '$baseUrl/admin/patients';
  static String get adminDoctors => '$baseUrl/admin/doctors';
  static String approvePatient(int id) => '$baseUrl/admin/patients/$id/approve';
  static String approveDoctor(int id) => '$baseUrl/admin/doctors/$id/approve';

  // Feedback & Notifications Routes
  static String get feedback => '$baseUrl/feedback';
  static String get notifications => '$baseUrl/notifications';
  static String markNotificationRead(int id) => '$baseUrl/notifications/$id/read';
  static String get markAllNotificationsRead => '$baseUrl/notifications/read-all';
}
