import 'package:flutter/material.dart';
import '../models/department.dart';
import '../models/doctor.dart';
import '../services/department_service.dart';

class DepartmentProvider extends ChangeNotifier {
  List<DepartmentModel> _departments = [];
  List<DoctorModel> _doctorsInSelectedDept = [];
  DepartmentModel? _selectedDepartment;
  bool _isLoadingDepartments = false;
  bool _isLoadingDoctors = false;
  String? _errorMessage;

  List<DepartmentModel> get departments => _departments;
  List<DoctorModel> get doctorsInSelectedDept => _doctorsInSelectedDept;
  DepartmentModel? get selectedDepartment => _selectedDepartment;
  bool get isLoadingDepartments => _isLoadingDepartments;
  bool get isLoadingDoctors => _isLoadingDoctors;
  String? get errorMessage => _errorMessage;

  Future<void> fetchDepartments() async {
    _isLoadingDepartments = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _departments = await DepartmentService.getDepartments();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoadingDepartments = false;
      notifyListeners();
    }
  }

  void selectDepartment(DepartmentModel? department) {
    _selectedDepartment = department;
    _doctorsInSelectedDept = [];
    notifyListeners();
  }

  Future<void> fetchDoctorsForSelectedDepartment({String? date, String? time}) async {
    if (_selectedDepartment == null) return;

    _isLoadingDoctors = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _doctorsInSelectedDept = await DepartmentService.getDoctorsInDepartment(
        _selectedDepartment!.id,
        date: date,
        time: time,
      );
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoadingDoctors = false;
      notifyListeners();
    }
  }
}
