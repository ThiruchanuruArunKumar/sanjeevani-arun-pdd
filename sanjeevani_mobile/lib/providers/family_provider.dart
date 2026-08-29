import 'package:flutter/material.dart';
import '../services/family_service.dart';

class FamilyProvider extends ChangeNotifier {
  List<dynamic> _searchResults = [];
  List<dynamic> _activeConnections = [];
  List<dynamic> _incomingRequests = [];
  List<dynamic> _outgoingRequests = [];

  bool _isLoading = false;
  bool _isSearching = false;
  String? _errorMessage;

  List<dynamic> get searchResults => _searchResults;
  List<dynamic> get activeConnections => _activeConnections;
  List<dynamic> get incomingRequests => _incomingRequests;
  List<dynamic> get outgoingRequests => _outgoingRequests;
  bool get isLoading => _isLoading;
  bool get isSearching => _isSearching;
  String? get errorMessage => _errorMessage;

  Future<void> fetchConnections() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final data = await FamilyService.getConnections();
      _activeConnections = data['activeConnections'] ?? [];
      _incomingRequests = data['incomingRequests'] ?? [];
      _outgoingRequests = data['outgoingRequests'] ?? [];
      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> searchPatients(String query) async {
    if (query.trim().isEmpty) {
      _searchResults = [];
      notifyListeners();
      return;
    }

    _isSearching = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _searchResults = await FamilyService.searchPatients(query.trim());
      _isSearching = false;
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString();
      _searchResults = [];
      _isSearching = false;
      notifyListeners();
    }
  }

  Future<bool> sendConnectionRequest(int targetPatientId) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await FamilyService.sendConnectionRequest(targetPatientId);
      await fetchConnections();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> respondToRequest(int connectionId, String action) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await FamilyService.respondToRequest(connectionId, action);
      await fetchConnections();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> updatePermissions({
    required int connectionId,
    required bool sharePrescriptions,
    required bool shareHistory,
    required bool shareSensitive,
  }) async {
    try {
      await FamilyService.updatePermissions(
        connectionId: connectionId,
        sharePrescriptions: sharePrescriptions,
        shareHistory: shareHistory,
        shareSensitive: shareSensitive,
      );
      await fetchConnections();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
      return false;
    }
  }

  void clearSearch() {
    _searchResults = [];
    notifyListeners();
  }
}
