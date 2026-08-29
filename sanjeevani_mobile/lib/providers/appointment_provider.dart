import 'package:flutter/material.dart';
import '../models/appointment.dart';
import '../services/appointment_service.dart';

class AppointmentProvider extends ChangeNotifier {
  List<AppointmentModel> _appointments = [];
  AppointmentModel? _selectedAppointment;
  List<StatusHistoryModel> _selectedHistory = [];
  int? _selectedMedicalRecordId;

  bool _isLoading = false;
  bool _isActionLoading = false;
  String? _errorMessage;

  List<AppointmentModel> get appointments => _appointments;
  AppointmentModel? get selectedAppointment => _selectedAppointment;
  List<StatusHistoryModel> get selectedHistory => _selectedHistory;
  int? get selectedMedicalRecordId => _selectedMedicalRecordId;

  bool get isLoading => _isLoading;
  bool get isActionLoading => _isActionLoading;
  String? get errorMessage => _errorMessage;

  List<AppointmentModel> get upcomingAppointments => _appointments.where((a) {
        return a.status == 'SUBMITTED_TO_ADMIN' ||
            a.status == 'DOCTOR_ASSIGNED' ||
            a.status == 'APPOINTMENT_SCHEDULED' ||
            a.status == 'PRESCRIPTION_PENDING';
      }).toList();

  List<AppointmentModel> get completedAppointments =>
      _appointments.where((a) => a.status == 'COMPLETED').toList();

  List<AppointmentModel> get cancelledAppointments =>
      _appointments.where((a) => a.status == 'CANCELLED' || a.status == 'DOCTOR_REJECTED').toList();

  Future<void> fetchAppointments() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _appointments = await AppointmentService.getAppointments();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> fetchAppointmentDetail(int id) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final resMap = await AppointmentService.getAppointmentDetail(id);
      _selectedAppointment = resMap['appointment'] as AppointmentModel;
      _selectedHistory = resMap['history'] as List<StatusHistoryModel>;
      _selectedMedicalRecordId = resMap['medicalRecordId'] as int?;
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> bookAppointment({
    required String symptoms,
    String? condition,
    required String severity,
    String? description,
    required String preferredDate,
    required String preferredTime,
    String? sufferingDays,
  }) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AppointmentService.requestAppointment(
        symptoms: symptoms,
        condition: condition,
        severity: severity,
        description: description,
        preferredDate: preferredDate,
        preferredTime: preferredTime,
        sufferingDays: sufferingDays,
      );
      await fetchAppointments();
      _isActionLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isActionLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> requestSos({
    required String symptoms,
    required int departmentId,
    int? doctorId,
  }) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AppointmentService.requestSosAppointment(
        symptoms: symptoms,
        departmentId: departmentId,
        doctorId: doctorId,
      );
      await fetchAppointments();
      _isActionLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isActionLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> cancelAppointment(int id, {String? reason}) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AppointmentService.cancelAppointment(id, reason: reason);
      await fetchAppointments();
      if (_selectedAppointment?.id == id) {
        await fetchAppointmentDetail(id);
      }
      _isActionLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isActionLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> doctorRespondAssignment(
    int id, {
    required String action,
    String? scheduledDate,
    String? scheduledTime,
    String? meetingInstructions,
    String? comment,
  }) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AppointmentService.respondToAssignment(
        id,
        action: action,
        scheduledDate: scheduledDate,
        scheduledTime: scheduledTime,
        meetingInstructions: meetingInstructions,
        comment: comment,
      );
      await fetchAppointments();
      if (_selectedAppointment?.id == id) {
        await fetchAppointmentDetail(id);
      }
      _isActionLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isActionLoading = false;
      notifyListeners();
      return false;
    }
  }
}
