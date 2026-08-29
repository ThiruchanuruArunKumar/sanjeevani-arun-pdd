import 'package:flutter/material.dart';
import '../models/medical_record.dart';
import '../models/prescription.dart';
import '../models/prescription_item.dart';
import '../services/record_service.dart';

class RecordProvider extends ChangeNotifier {
  List<MedicalRecordModel> _records = [];
  List<PrescriptionModel> _prescriptions = [];
  MedicalRecordModel? _selectedRecord;
  bool _isLoading = false;
  bool _isActionLoading = false;
  String? _errorMessage;

  List<MedicalRecordModel> get records => _records;
  List<PrescriptionModel> get prescriptions => _prescriptions;
  MedicalRecordModel? get selectedRecord => _selectedRecord;
  bool get isLoading => _isLoading;
  bool get isActionLoading => _isActionLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchMedicalRecords({int? patientId}) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _records = await RecordService.getMedicalRecords(patientId: patientId);
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> fetchPrescriptions({int? patientId}) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _prescriptions = await RecordService.getPrescriptions(patientId: patientId);
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> fetchRecordDetail(int recordId) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _selectedRecord = await RecordService.getMedicalRecordDetail(recordId);
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> createConsultation({
    required int appointmentId,
    required String diagnosis,
    required String symptoms,
    String? clinicalNotes,
    String? tests,
    String? followUpInstructions,
    String? followUpDate,
    required List<PrescriptionItemModel> prescriptionItems,
  }) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await RecordService.createConsultation(
        appointmentId: appointmentId,
        diagnosis: diagnosis,
        symptoms: symptoms,
        clinicalNotes: clinicalNotes,
        tests: tests,
        followUpInstructions: followUpInstructions,
        followUpDate: followUpDate,
        prescriptionItems: prescriptionItems,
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

  Future<bool> approvePrescription(int prescriptionId, {required String action, String? adminNotes}) async {
    _isActionLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await RecordService.approvePrescription(prescriptionId, action: action, adminNotes: adminNotes);
      await fetchPrescriptions();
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
