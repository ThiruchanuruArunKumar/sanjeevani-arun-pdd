import 'package:flutter/material.dart';
import '../models/user.dart';
import '../services/auth_service.dart';
import '../utils/storage_service.dart';

class AuthProvider extends ChangeNotifier {
  UserModel? _currentUser;
  String? _token;
  bool _isLoading = false;
  bool _isInitialized = false;
  String? _errorMessage;

  UserModel? get currentUser => _currentUser;
  String? get token => _token;
  bool get isLoading => _isLoading;
  bool get isInitialized => _isInitialized;
  bool get isAuthenticated => _token != null && _currentUser != null;
  String? get errorMessage => _errorMessage;

  String get userRole => _currentUser?.role ?? '';

  Future<void> initializeAuth() async {
    _isLoading = true;
    notifyListeners();

    try {
      final savedToken = await StorageService.getToken();
      if (savedToken != null && savedToken.isNotEmpty) {
        _token = savedToken;
        final user = await AuthService.getMe().timeout(
          const Duration(seconds: 5),
          onTimeout: () => throw Exception('Connection timeout during auth init'),
        );
        _currentUser = user;
      }
    } catch (e) {
      _token = null;
      _currentUser = null;
      await StorageService.clearSession().catchError((_) {});
    } finally {
      _isLoading = false;
      _isInitialized = true;
      notifyListeners();
    }
  }

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final data = await AuthService.login(email, password);
      _token = data['token'];
      await StorageService.saveToken(_token!);

      _currentUser = UserModel.fromJson(data['user']);
      await StorageService.saveUserData(data['user']);

      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> registerPatient({
    required String email,
    required String password,
    required String fullName,
    required String dob,
    required String gender,
    required String phone,
    required String address,
    required String emergencyContact,
    required String bloodGroup,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AuthService.registerPatient(
        email: email,
        password: password,
        fullName: fullName,
        dob: dob,
        gender: gender,
        phone: phone,
        address: address,
        emergencyContact: emergencyContact,
        bloodGroup: bloodGroup,
      );

      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> registerDoctor({
    required String email,
    required String password,
    required String fullName,
    required String phone,
    required String qualification,
    required String specialization,
    required int experience,
    int? preferredDepartmentId,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await AuthService.registerDoctor(
        email: email,
        password: password,
        fullName: fullName,
        phone: phone,
        qualification: qualification,
        specialization: specialization,
        experience: experience,
        preferredDepartmentId: preferredDepartmentId,
      );

      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> updateProfile(Map<String, dynamic> updateData) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final updatedUser = await AuthService.updateProfile(updateData);
      _currentUser = updatedUser;
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    _token = null;
    _currentUser = null;
    await StorageService.clearSession();
    notifyListeners();
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }
}
