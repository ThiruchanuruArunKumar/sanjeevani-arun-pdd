import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/admin_provider.dart';
import '../../widgets/status_chip.dart';
import '../../widgets/empty_state.dart';

class AdminUsersScreen extends StatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  State<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    Future.microtask(() {
      final adminProv = Provider.of<AdminProvider>(context, listen: false);
      adminProv.fetchPatients();
      adminProv.fetchDoctors();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  void _updatePatientStatus(int patientId, String status) async {
    final adminProv = Provider.of<AdminProvider>(context, listen: false);
    final success = await adminProv.updatePatientStatus(patientId, status);
    if (mounted && success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Patient status updated to $status')),
      );
    }
  }

  void _updateDoctorStatus(int doctorId, String status) async {
    final adminProv = Provider.of<AdminProvider>(context, listen: false);
    final success = await adminProv.updateDoctorStatus(doctorId, status);
    if (mounted && success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Doctor status updated to $status')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final adminProv = Provider.of<AdminProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('User Management'),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.white,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          tabs: [
            Tab(text: 'Patients (${adminProv.patients.length})'),
            Tab(text: 'Doctors (${adminProv.doctors.length})'),
          ],
        ),
      ),
      body: adminProv.isLoading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabController,
              children: [
                // Patients List Tab
                _buildUserList(
                  items: adminProv.patients,
                  isDoctor: false,
                  onApprove: (id) => _updatePatientStatus(id, 'APPROVED'),
                  onReject: (id) => _updatePatientStatus(id, 'REJECTED'),
                ),
                // Doctors List Tab
                _buildUserList(
                  items: adminProv.doctors,
                  isDoctor: true,
                  onApprove: (id) => _updateDoctorStatus(id, 'APPROVED'),
                  onReject: (id) => _updateDoctorStatus(id, 'REJECTED'),
                ),
              ],
            ),
    );
  }

  Widget _buildUserList({
    required List items,
    required bool isDoctor,
    required Function(int) onApprove,
    required Function(int) onReject,
  }) {
    if (items.isEmpty) {
      return EmptyStateWidget(
        title: 'No ${isDoctor ? "Doctors" : "Patients"} Found',
        message: 'Registered ${isDoctor ? "doctor" : "patient"} accounts will appear here.',
        icon: Icons.people_outline,
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final u = items[index];
        final id = u['id'] is int ? u['id'] : int.parse(u['id'].toString());
        final name = u['full_name'] ?? 'User';
        final email = u['email'] ?? '';
        final status = u['user_status'] ?? u['status'] ?? 'APPROVED';

        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        isDoctor ? 'Dr. $name' : name,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                    ),
                    StatusChip(status: status),
                  ],
                ),
                const SizedBox(height: 4),
                Text(email, style: const TextStyle(color: Colors.grey)),
                if (isDoctor && u['qualification'] != null) ...[
                  const SizedBox(height: 4),
                  Text('${u['qualification']} - ${u['specialization']} (${u['experience']} yrs exp)',
                      style: const TextStyle(fontSize: 13, color: Color(0xFF475569))),
                ],
                if (!isDoctor && u['patient_id'] != null) ...[
                  const SizedBox(height: 4),
                  Text('ID: ${u['patient_id']} | Phone: ${u['phone']}',
                      style: const TextStyle(fontSize: 13, color: Color(0xFF475569))),
                ],

                if (status == 'PENDING') ...[
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => onReject(id),
                          style: OutlinedButton.styleFrom(foregroundColor: Colors.redAccent),
                          child: const Text('Reject'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ElevatedButton(
                          onPressed: () => onApprove(id),
                          style: ElevatedButton.styleFrom(backgroundColor: Colors.green),
                          child: const Text('Approve'),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}
