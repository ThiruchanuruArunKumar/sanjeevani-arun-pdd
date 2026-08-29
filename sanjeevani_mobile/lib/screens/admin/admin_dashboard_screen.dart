import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/admin_provider.dart';
import '../../providers/appointment_provider.dart';
import '../../providers/record_provider.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      final adminProv = Provider.of<AdminProvider>(context, listen: false);
      adminProv.fetchPatients();
      adminProv.fetchDoctors();

      Provider.of<AppointmentProvider>(context, listen: false).fetchAppointments();
      Provider.of<RecordProvider>(context, listen: false).fetchPrescriptions();
    });
  }

  void _refreshAll() {
    final adminProv = Provider.of<AdminProvider>(context, listen: false);
    adminProv.fetchPatients();
    adminProv.fetchDoctors();
    Provider.of<AppointmentProvider>(context, listen: false).fetchAppointments();
    Provider.of<RecordProvider>(context, listen: false).fetchPrescriptions();
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final adminProvider = Provider.of<AdminProvider>(context);
    final apptProvider = Provider.of<AppointmentProvider>(context);
    final recordProvider = Provider.of<RecordProvider>(context);

    final totalPatients = adminProvider.patients.length;
    final totalDoctors = adminProvider.doctors.length;
    final totalAppts = apptProvider.appointments.length;
    final pendingTriage = apptProvider.appointments.where((a) => a.status == 'SUBMITTED_TO_ADMIN').length;
    final pendingRx = recordProvider.prescriptions.where((p) => p.status == 'PENDING_ADMIN_APPROVAL').length;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Image.asset(
              'assets/images/app_logo.png',
              height: 28,
              width: 28,
              fit: BoxFit.contain,
              errorBuilder: (_, __, ___) => const Icon(Icons.admin_panel_settings, size: 22, color: Colors.white),
            ),
            const SizedBox(width: 8),
            const Text('Hospital Admin Portal'),
          ],
        ),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _refreshAll),
          IconButton(icon: const Icon(Icons.logout), onPressed: () => authProvider.logout()),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async => _refreshAll(),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Welcome Admin Header
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [AppTheme.primaryTeal, Color(0xFF1E293B)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('System Control Center', style: TextStyle(color: Colors.white70, fontSize: 13)),
                    SizedBox(height: 4),
                    Text(
                      'Hospital Administrator',
                      style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.white),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // KPI Grid
              GridView.count(
                crossAxisCount: 2,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                children: [
                  _AdminMetricCard(
                    title: 'Total Patients',
                    value: '$totalPatients',
                    color: const Color(0xFF2563EB),
                    icon: Icons.people_outline,
                  ),
                  _AdminMetricCard(
                    title: 'Total Doctors',
                    value: '$totalDoctors',
                    color: const Color(0xFF0D9488),
                    icon: Icons.medical_services_outlined,
                  ),
                  _AdminMetricCard(
                    title: 'Pending Triage',
                    value: '$pendingTriage',
                    color: const Color(0xFFD97706),
                    icon: Icons.alt_route_outlined,
                  ),
                  _AdminMetricCard(
                    title: 'Pending Rx',
                    value: '$pendingRx',
                    color: const Color(0xFF7E22CE),
                    icon: Icons.medication_outlined,
                  ),
                ],
              ),

              const SizedBox(height: 28),

              const Text(
                'Recent Appointment Activity',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
              ),
              const SizedBox(height: 12),

              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Total System Cases', style: TextStyle(fontWeight: FontWeight.w600)),
                          Text('$totalAppts', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                        ],
                      ),
                      const Divider(height: 20),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Completed Cases', style: TextStyle(color: Colors.green)),
                          Text(
                            '${apptProvider.completedAppointments.length}',
                            style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.green),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Cancelled Cases', style: TextStyle(color: Colors.red)),
                          Text(
                            '${apptProvider.cancelledAppointments.length}',
                            style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.red),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AdminMetricCard extends StatelessWidget {
  final String title;
  final String value;
  final Color color;
  final IconData icon;

  const _AdminMetricCard({
    required this.title,
    required this.value,
    required this.color,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 30),
            const Spacer(),
            Text(value, style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold, color: color)),
            const SizedBox(height: 2),
            Text(title, style: const TextStyle(fontSize: 13, color: AppTheme.textSecondary)),
          ],
        ),
      ),
    );
  }
}
