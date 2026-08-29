import 'package:flutter/material.dart';
import '../services/admin_service.dart';
import '../services/appointment_service.dart';

class AdminProvider extends ChangeNotifier {
  List<dynamic> _patients = [];
  List<dynamic> _doctors = [];
  bool _isLoading = false;
  bool _isActionLoading = false;
  String? _errorMessage;

  List<dynamic> get patients => _patients;
  List<dynamic> get doctors => _doctors;
  bool get isLoading => _isLoading;
  bool get isActionLoading => _isActionLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchPatients() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _patients = await AdminService.getPatients();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> fetchDoctors() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _doctors = await AdminService.getDoctors();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> updatePatientStatus(int patientId, String status) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AdminService.updatePatientStatus(patientId, status);
      await fetchPatients();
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

  Future<bool> updateDoctorStatus(int doctorId, String status, {int? departmentId}) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AdminService.updateDoctorStatus(doctorId, status, departmentId: departmentId);
      await fetchDoctors();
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

  Future<bool> assignAppointment(int apptId, {required int departmentId, required int doctorId, String? comment}) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AppointmentService.assignAppointment(
        apptId,
        departmentId: departmentId,
        doctorId: doctorId,
        comment: comment,
      );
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
