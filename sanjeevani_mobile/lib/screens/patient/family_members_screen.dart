import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/medical_record.dart';
import '../../models/prescription.dart';
import '../../providers/family_provider.dart';
import '../../services/record_service.dart';

class FamilyMembersScreen extends StatefulWidget {
  const FamilyMembersScreen({super.key});

  @override
  State<FamilyMembersScreen> createState() => _FamilyMembersScreenState();
}

class _FamilyMembersScreenState extends State<FamilyMembersScreen> {
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      if (mounted) {
        Provider.of<FamilyProvider>(context, listen: false).fetchConnections();
      }
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _handleSearch() {
    final query = _searchController.text.trim();
    if (query.isNotEmpty) {
      FocusScope.of(context).unfocus();
      Provider.of<FamilyProvider>(context, listen: false).searchPatients(query);
    }
  }

  void _sendRequest(dynamic targetIdRaw, String targetName) async {
    final provider = Provider.of<FamilyProvider>(context, listen: false);
    
    int? targetId;
    if (targetIdRaw is int) {
      targetId = targetIdRaw;
    } else if (targetIdRaw != null) {
      targetId = int.tryParse(targetIdRaw.toString());
    }

    if (targetId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Invalid patient ID for request'), backgroundColor: Colors.redAccent),
      );
      return;
    }

    final success = await provider.sendConnectionRequest(targetId);

    if (!mounted) return;

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Family connection request sent to $targetName!'),
          backgroundColor: AppTheme.primaryTeal,
        ),
      );
      _searchController.clear();
      provider.clearSearch();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(provider.errorMessage ?? 'Failed to send request'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  void _showFamilyMemberRecordsModal(BuildContext context, Map<String, dynamic> conn) {
    final fullName = conn['full_name']?.toString() ?? 'Family Member';
    final patientIdStr = conn['patient_id']?.toString() ?? '';
    final familyPatientId = conn['family_patient_id'] is int
        ? conn['family_patient_id']
        : (conn['family_patient_id'] != null ? int.tryParse(conn['family_patient_id'].toString()) : null);
    final bool canViewPrescriptions = conn['can_view_prescriptions'] == true;
    final bool canViewHistory = conn['can_view_history'] == true;
    final phoneStr = conn['phone']?.toString() ?? '';
    final emailStr = conn['email']?.toString() ?? '';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return Container(
          height: MediaQuery.of(ctx).size.height * 0.82,
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: AppTheme.primaryLight,
                    child: Icon(conn['gender'] == 'Female' ? Icons.woman : Icons.man, color: AppTheme.primaryTeal, size: 28),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(fullName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textPrimary)),
                        Text('Patient ID: $patientIdStr ${phoneStr.isNotEmpty ? "• $phoneStr" : ""}', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                        if (emailStr.isNotEmpty) Text(emailStr, style: const TextStyle(fontSize: 11, color: Colors.grey)),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: canViewHistory ? const Color(0xFFECFDF5) : Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: canViewHistory ? const Color(0xFFA7F3D0) : Colors.grey.shade300),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Consultation History', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey)),
                          const SizedBox(height: 2),
                          Text(
                            canViewHistory ? 'Sharing Granted' : 'Not Shared',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: canViewHistory ? const Color(0xFF065F46) : Colors.grey.shade600),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: canViewPrescriptions ? const Color(0xFFECFDF5) : Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: canViewPrescriptions ? const Color(0xFFA7F3D0) : Colors.grey.shade300),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Prescriptions', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey)),
                          const SizedBox(height: 2),
                          Text(
                            canViewPrescriptions ? 'Sharing Granted' : 'Not Shared',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: canViewPrescriptions ? const Color(0xFF065F46) : Colors.grey.shade600),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const Divider(height: 24),

              if (!canViewHistory && !canViewPrescriptions)
                Expanded(
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.lock_outline, size: 54, color: Colors.amber.shade700),
                          const SizedBox(height: 16),
                          Text(
                            'Sharing Rights Not Granted Yet',
                            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.amber.shade900),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            '$fullName has not granted permission to view their prescriptions or consultation history.\n\nThey can enable sharing from their own Sanjeevani Family Health Portal.',
                            style: const TextStyle(fontSize: 13, color: Colors.grey),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  ),
                )
              else
                Expanded(
                  child: DefaultTabController(
                    length: 2,
                    child: Column(
                      children: [
                        const TabBar(
                          labelColor: AppTheme.primaryTeal,
                          unselectedLabelColor: Colors.grey,
                          indicatorColor: AppTheme.primaryTeal,
                          tabs: [
                            Tab(text: 'Medical Records'),
                            Tab(text: 'Prescriptions'),
                          ],
                        ),
                        Expanded(
                          child: TabBarView(
                            children: [
                              // Medical Records Tab
                              !canViewHistory
                                  ? const Center(child: Text('Visit history not shared by family member.'))
                                  : FutureBuilder<List<MedicalRecordModel>>(
                                      future: RecordService.getMedicalRecords(patientId: familyPatientId),
                                      builder: (context, snapshot) {
                                        if (snapshot.connectionState == ConnectionState.waiting) {
                                          return const Center(child: CircularProgressIndicator());
                                        }
                                        if (snapshot.hasError) {
                                          return Center(child: Text('Error: ${snapshot.error}'));
                                        }
                                        final records = snapshot.data ?? [];
                                        if (records.isEmpty) {
                                          return const Center(child: Text('No medical records shared yet.'));
                                        }
                                        return ListView.builder(
                                          padding: const EdgeInsets.only(top: 12),
                                          itemCount: records.length,
                                          itemBuilder: (context, index) {
                                            final r = records[index];
                                            return Card(
                                              margin: const EdgeInsets.only(bottom: 10),
                                              child: ListTile(
                                                title: Text(r.diagnosis, style: const TextStyle(fontWeight: FontWeight.bold)),
                                                subtitle: Text('Doctor: ${r.doctorName ?? "N/A"} (${r.departmentName ?? "General"})\nSymptoms: ${r.symptoms}'),
                                                trailing: Text(r.createdAt.split('T')[0], style: const TextStyle(fontSize: 11, color: Colors.grey)),
                                              ),
                                            );
                                          },
                                        );
                                      },
                                    ),
                              // Prescriptions Tab
                              !canViewPrescriptions
                                  ? const Center(child: Text('Prescriptions not shared by family member.'))
                                  : FutureBuilder<List<PrescriptionModel>>(
                                      future: RecordService.getPrescriptions(patientId: familyPatientId),
                                      builder: (context, snapshot) {
                                        if (snapshot.connectionState == ConnectionState.waiting) {
                                          return const Center(child: CircularProgressIndicator());
                                        }
                                        if (snapshot.hasError) {
                                          return Center(child: Text('Error: ${snapshot.error}'));
                                        }
                                        final prescriptions = snapshot.data ?? [];
                                        if (prescriptions.isEmpty) {
                                          return const Center(child: Text('No prescriptions shared yet.'));
                                        }
                                        return ListView.builder(
                                          padding: const EdgeInsets.only(top: 12),
                                          itemCount: prescriptions.length,
                                          itemBuilder: (context, index) {
                                            final p = prescriptions[index];
                                            return Card(
                                              margin: const EdgeInsets.only(bottom: 10),
                                              child: ExpansionTile(
                                                title: Text(p.diagnosis ?? 'Prescription #${p.id}', style: const TextStyle(fontWeight: FontWeight.bold)),
                                                subtitle: Text('Doctor: ${p.doctorName ?? "N/A"} • Status: ${p.status}'),
                                                children: [
                                                  if (p.items.isEmpty)
                                                    const Padding(padding: EdgeInsets.all(12), child: Text('No items in prescription'))
                                                  else
                                                    ...p.items.map((item) => ListTile(
                                                          dense: true,
                                                          title: Text(item.medicineName, style: const TextStyle(fontWeight: FontWeight.w600)),
                                                          subtitle: Text('${item.dosage} • ${item.frequency} for ${item.duration}'),
                                                        )),
                                                ],
                                              ),
                                            );
                                          },
                                        );
                                      },
                                    ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildSearchTab(FamilyProvider familyProvider) {
    return RefreshIndicator(
      onRefresh: () async {
        if (_searchController.text.isNotEmpty) {
          _handleSearch();
        }
      },
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Search & Connect Relatives',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
            ),
            const SizedBox(height: 4),
            const Text(
              'Search by Patient ID (e.g. SAN-PAT-000001), Name, or Phone',
              style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
            ),
            const SizedBox(height: 14),

            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    onSubmitted: (_) => _handleSearch(),
                    onChanged: (val) {
                      setState(() {});
                      if (val.trim().isEmpty) {
                        familyProvider.clearSearch();
                      } else if (val.trim().length > 2) {
                        familyProvider.searchPatients(val.trim());
                      }
                    },
                    decoration: InputDecoration(
                      hintText: 'e.g. SAN-PAT-000001 or Rohan',
                      hintStyle: const TextStyle(fontSize: 13, color: Colors.grey),
                      prefixIcon: const Icon(Icons.search, color: AppTheme.primaryTeal),
                      suffixIcon: _searchController.text.isNotEmpty
                          ? IconButton(
                              icon: const Icon(Icons.clear, size: 18),
                              onPressed: () {
                                setState(() {
                                  _searchController.clear();
                                });
                                familyProvider.clearSearch();
                              },
                            )
                          : null,
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(vertical: 12, horizontal: 16),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide(color: Colors.grey.shade300),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                SizedBox(
                  height: 48,
                  width: 90,
                  child: ElevatedButton(
                    onPressed: _handleSearch,
                    style: ElevatedButton.styleFrom(
                      minimumSize: const Size(75, 48),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: const Text('Search', style: TextStyle(fontSize: 14)),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            // Search Results Feed
            if (familyProvider.isSearching)
              const Padding(
                padding: EdgeInsets.all(30),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (familyProvider.searchResults.isEmpty)
              Card(
                elevation: 1,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Center(
                    child: Column(
                      children: [
                        Icon(Icons.person_search_outlined, size: 48, color: Colors.grey.shade400),
                        const SizedBox(height: 12),
                        Text(
                          _searchController.text.isEmpty
                              ? 'Enter Patient ID or Name above to search'
                              : 'No patients found matching "${_searchController.text}"',
                          style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.textPrimary, fontSize: 14),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Ask your family member for their Sanjeevani Patient ID.',
                          style: TextStyle(fontSize: 12, color: Colors.grey),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                ),
              )
            else
              Column(
                children: familyProvider.searchResults.map((item) {
                  final fullName = item['full_name']?.toString() ?? 'Patient';
                  final patientIdStr = item['patient_id']?.toString() ?? 'ID N/A';
                  final emailStr = item['email']?.toString() ?? '';
                  final itemId = item['id'] is int ? item['id'] : int.tryParse(item['id']?.toString() ?? '');

                  final connectionStatus = item['connection_status']?.toString();
                  final isConnected = connectionStatus == 'ACCEPTED' ||
                      familyProvider.activeConnections.any((c) => (c['family_patient_id'] != null && c['family_patient_id'] == itemId) || c['id'] == itemId);
                  final isPending = connectionStatus == 'PENDING' ||
                      familyProvider.outgoingRequests.any((r) => (r['target_patient_id'] != null && r['target_patient_id'] == itemId) || r['id'] == itemId) ||
                      familyProvider.incomingRequests.any((r) => (r['requester_patient_id'] != null && r['requester_patient_id'] == itemId) || r['id'] == itemId);

                  return Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Row(
                        children: [
                          const CircleAvatar(
                            backgroundColor: AppTheme.primaryLight,
                            child: Icon(Icons.person, color: AppTheme.primaryTeal),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  fullName,
                                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  'Patient ID: $patientIdStr',
                                  style: const TextStyle(fontSize: 12, color: AppTheme.primaryTeal, fontWeight: FontWeight.w600),
                                ),
                                if (emailStr.isNotEmpty)
                                  Text(
                                    emailStr,
                                    style: const TextStyle(fontSize: 11, color: Colors.grey),
                                  ),
                              ],
                            ),
                          ),
                          if (isConnected)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: const Color(0xFFDCFCE7),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: const Color(0xFF86EFAC)),
                              ),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.check_circle, size: 14, color: Color(0xFF15803D)),
                                  SizedBox(width: 4),
                                  Text(
                                    'Connected',
                                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF15803D)),
                                  ),
                                ],
                              ),
                            )
                          else if (isPending)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: const Color(0xFFFEF3C7),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: const Color(0xFFFDE68A)),
                              ),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.hourglass_top, size: 14, color: Color(0xFFD97706)),
                                  SizedBox(width: 4),
                                  Text(
                                    'Request Pending',
                                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFFD97706)),
                                  ),
                                ],
                              ),
                            )
                          else
                            SizedBox(
                              width: 100,
                              height: 38,
                              child: ElevatedButton.icon(
                                icon: const Icon(Icons.person_add, size: 14),
                                label: const Text('Connect', style: TextStyle(fontSize: 12)),
                                style: ElevatedButton.styleFrom(
                                  minimumSize: const Size(80, 38),
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                ),
                                onPressed: () => _sendRequest(item['id'], fullName),
                              ),
                            ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildActiveTab(FamilyProvider familyProvider) {
    return RefreshIndicator(
      onRefresh: () => familyProvider.fetchConnections(),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        physics: const AlwaysScrollableScrollPhysics(),
        child: familyProvider.isLoading
            ? const Padding(
                padding: EdgeInsets.all(40),
                child: Center(child: CircularProgressIndicator()),
              )
            : familyProvider.activeConnections.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 40),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.family_restroom, size: 64, color: Colors.grey.shade400),
                          const SizedBox(height: 14),
                          const Text(
                            'No connected family members yet',
                            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Use the Search tab above to find and connect family members.',
                            style: TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  )
                : Column(
                    children: familyProvider.activeConnections.map((conn) {
                      final connectionId = conn['id'] is int ? conn['id'] : int.parse(conn['id'].toString());
                      final bool sharePrescriptions = conn['share_prescriptions'] == true;
                      final bool shareHistory = conn['share_history'] == true;
                      final fullName = conn['full_name']?.toString() ?? 'Family Member';
                      final patientIdStr = conn['patient_id']?.toString() ?? '';
                      final phoneStr = conn['phone']?.toString() ?? '';

                      return Card(
                        margin: const EdgeInsets.only(bottom: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  CircleAvatar(
                                    backgroundColor: AppTheme.primaryLight,
                                    child: Icon(
                                      conn['gender'] == 'Female' ? Icons.woman : Icons.man,
                                      color: AppTheme.primaryTeal,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          fullName,
                                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          'ID: $patientIdStr • $phoneStr',
                                          style: const TextStyle(fontSize: 12, color: Colors.grey),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFDCFCE7),
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: const Text(
                                      'Connected',
                                      style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF15803D)),
                                    ),
                                  ),
                                ],
                              ),

                              const Divider(height: 24),

                              SizedBox(
                                width: double.infinity,
                                child: ElevatedButton.icon(
                                  onPressed: () => _showFamilyMemberRecordsModal(context, conn),
                                  icon: const Icon(Icons.folder_shared_outlined, size: 18),
                                  label: const Text('View Shared Records & Details'),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppTheme.primaryTeal,
                                    foregroundColor: Colors.white,
                                    padding: const EdgeInsets.symmetric(vertical: 10),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),

                              const Text(
                                'Medical Record Sharing Rights:',
                                style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                              ),
                              const SizedBox(height: 4),

                              SwitchListTile(
                                contentPadding: EdgeInsets.zero,
                                dense: true,
                                title: const Text('Share My Prescriptions'),
                                value: sharePrescriptions,
                                onChanged: (val) {
                                  familyProvider.updatePermissions(
                                    connectionId: connectionId,
                                    sharePrescriptions: val,
                                    shareHistory: shareHistory,
                                    shareSensitive: false,
                                  );
                                },
                              ),
                              SwitchListTile(
                                contentPadding: EdgeInsets.zero,
                                dense: true,
                                title: const Text('Share My Consultation History'),
                                value: shareHistory,
                                onChanged: (val) {
                                  familyProvider.updatePermissions(
                                    connectionId: connectionId,
                                    sharePrescriptions: sharePrescriptions,
                                    shareHistory: val,
                                    shareSensitive: false,
                                  );
                                },
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
      ),
    );
  }

  Widget _buildRequestsTab(FamilyProvider familyProvider) {
    return RefreshIndicator(
      onRefresh: () => familyProvider.fetchConnections(),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        physics: const AlwaysScrollableScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Incoming Connection Requests',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
            ),
            const SizedBox(height: 10),

            if (familyProvider.incomingRequests.isEmpty)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Center(
                    child: Text('No pending incoming requests', style: TextStyle(color: Colors.grey)),
                  ),
                ),
              )
            else
              Column(
                children: familyProvider.incomingRequests.map((req) {
                  final connId = req['id'] is int ? req['id'] : int.parse(req['id'].toString());
                  final name = req['full_name']?.toString() ?? 'Family Member';
                  final patId = req['patient_id']?.toString() ?? '';

                  return Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            name,
                            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Patient ID: $patId',
                            style: const TextStyle(fontSize: 13, color: Colors.grey),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton(
                                  onPressed: () => familyProvider.respondToRequest(connId, 'REJECT'),
                                  style: OutlinedButton.styleFrom(
                                    foregroundColor: Colors.redAccent,
                                    minimumSize: const Size(0, 44),
                                  ),
                                  child: const Text('Decline'),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: ElevatedButton(
                                  onPressed: () => familyProvider.respondToRequest(connId, 'ACCEPT'),
                                  style: ElevatedButton.styleFrom(
                                    minimumSize: const Size(0, 44),
                                  ),
                                  child: const Text('Accept Connection'),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),

            const SizedBox(height: 24),
            const Text(
              'Outgoing Sent Requests',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
            ),
            const SizedBox(height: 10),

            if (familyProvider.outgoingRequests.isEmpty)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Center(
                    child: Text('No pending outgoing requests', style: TextStyle(color: Colors.grey)),
                  ),
                ),
              )
            else
              Column(
                children: familyProvider.outgoingRequests.map((req) {
                  final name = req['full_name']?.toString() ?? 'Target Patient';
                  final patId = req['patient_id']?.toString() ?? '';

                  return Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      title: Text(name),
                      subtitle: Text('ID: $patId'),
                      trailing: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF3C7),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Text(
                          'Pending Approval',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFFD97706)),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final familyProvider = Provider.of<FamilyProvider>(context);

    return DefaultTabController(
      length: 3,
      child: Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        appBar: AppBar(
          title: const Text('Family Health Portal'),
          bottom: TabBar(
            indicatorColor: Colors.white,
            indicatorWeight: 3,
            labelColor: Colors.white,
            unselectedLabelColor: Colors.white70,
            tabs: [
              Tab(
                icon: const Icon(Icons.search, size: 20),
                text: 'Search (${familyProvider.searchResults.length})',
              ),
              Tab(
                icon: const Icon(Icons.people_outline, size: 20),
                text: 'Active (${familyProvider.activeConnections.length})',
              ),
              Tab(
                icon: const Icon(Icons.mark_email_unread_outlined, size: 20),
                text: 'Requests (${familyProvider.incomingRequests.length})',
              ),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            _buildSearchTab(familyProvider),
            _buildActiveTab(familyProvider),
            _buildRequestsTab(familyProvider),
          ],
        ),
      ),
    );
  }
}
