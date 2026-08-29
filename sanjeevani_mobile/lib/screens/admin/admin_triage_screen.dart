import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/appointment.dart';
import '../../models/department.dart';
import '../../models/doctor.dart';
import '../../providers/appointment_provider.dart';
import '../../providers/department_provider.dart';
import '../../providers/admin_provider.dart';
import '../../widgets/status_chip.dart';
import '../../widgets/empty_state.dart';
import '../../utils/date_formatter.dart';

class AdminTriageScreen extends StatefulWidget {
  const AdminTriageScreen({super.key});

  @override
  State<AdminTriageScreen> createState() => _AdminTriageScreenState();
}

class _AdminTriageScreenState extends State<AdminTriageScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<AppointmentProvider>(context, listen: false).fetchAppointments();
      Provider.of<DepartmentProvider>(context, listen: false).fetchDepartments();
    });
  }

  void _showAssignModal(AppointmentModel appt) {
    DepartmentModel? selectedDept;
    DoctorModel? selectedDoc;
    final commentCtrl = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (context, setModalState) {
          final deptProv = Provider.of<DepartmentProvider>(context);
          return Padding(
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 20,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Triage Review #${appt.id}',
                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: appt.severity == 'CRITICAL' || appt.severity == 'HIGH'
                              ? Colors.red.shade100
                              : Colors.amber.shade100,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          '${appt.severity} Severity',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: appt.severity == 'CRITICAL' || appt.severity == 'HIGH'
                                ? Colors.red.shade900
                                : Colors.amber.shade900,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Patient Health Review Card
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.grey.shade50,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.grey.shade300),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Patient: ${appt.patientName ?? "Patient ID #${appt.patientId}"}',
                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                        ),
                        if (appt.patientIdStr != null || appt.gender != null || appt.phone != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 2, bottom: 6),
                            child: Text(
                              'ID: ${appt.patientIdStr ?? appt.patientId} ${appt.gender != null ? "• ${appt.gender}" : ""} ${appt.bloodGroup != null ? "• Blood: ${appt.bloodGroup}" : ""}',
                              style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                            ),
                          ),
                        const Divider(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text('Health Reason / Problem:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey)),
                                  Text(appt.condition ?? appt.symptoms ?? 'General Checkup', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.primaryTeal)),
                                ],
                              ),
                            ),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text('Days Suffering:', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey)),
                                  Text(appt.sufferingDays ?? 'Not specified', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.deepOrange)),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text('Symptoms: ${appt.symptoms ?? "None listed"}', style: const TextStyle(fontSize: 12)),
                        Text('Requested Slot: ${DateFormatter.formatDate(appt.preferredDate)} at ${appt.preferredTime}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.blue)),
                        if (appt.description != null && appt.description!.isNotEmpty) ...[
                          const SizedBox(height: 6),
                          Text('Notes: "${appt.description}"', style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: Colors.black87)),
                        ],
                      ],
                    ),
                  ),

                  const SizedBox(height: 16),
                  const Text('Assign Clinical Department', style: TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<DepartmentModel>(
                    value: selectedDept,
                    hint: const Text('Choose Department'),
                    items: deptProv.departments
                        .map((d) => DropdownMenuItem(value: d, child: Text(d.name)))
                        .toList(),
                    onChanged: (val) {
                      setModalState(() {
                        selectedDept = val;
                        selectedDoc = null;
                      });
                      if (val != null) {
                        deptProv.selectDepartment(val);
                        deptProv.fetchDoctorsForSelectedDepartment(date: appt.preferredDate, time: appt.preferredTime);
                      }
                    },
                    decoration: const InputDecoration(),
                  ),

                  const SizedBox(height: 14),

                  if (selectedDept != null) ...[
                    const Text('Select Doctor', style: TextStyle(fontWeight: FontWeight.w600)),
                    const SizedBox(height: 6),
                    deptProv.isLoadingDoctors
                        ? const Center(child: CircularProgressIndicator())
                        : DropdownButtonFormField<DoctorModel>(
                            value: selectedDoc,
                            hint: const Text('Choose Doctor'),
                            items: deptProv.doctorsInSelectedDept
                                .map((doc) => DropdownMenuItem(
                                      value: doc,
                                      child: Text('Dr. ${doc.fullName} (${doc.busySlotCount} busy slots)'),
                                    ))
                                .toList(),
                            onChanged: (val) => setModalState(() => selectedDoc = val),
                            decoration: const InputDecoration(),
                          ),
                    const SizedBox(height: 14),
                  ],

                  TextField(
                    controller: commentCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Admin Note / Triage Comment',
                      hintText: 'Case assigned based on symptom review',
                    ),
                  ),

                  const SizedBox(height: 20),

                  ElevatedButton(
                    onPressed: (selectedDept == null || selectedDoc == null)
                        ? null
                        : () async {
                            final parentContext = context;
                            final apptProv = Provider.of<AppointmentProvider>(parentContext, listen: false);
                            final adminProv = Provider.of<AdminProvider>(parentContext, listen: false);
                            final messenger = ScaffoldMessenger.of(parentContext);
                            final docName = selectedDoc!.fullName;

                            Navigator.pop(ctx);
                            final success = await adminProv.assignAppointment(
                              appt.id,
                              departmentId: selectedDept!.id,
                              doctorId: selectedDoc!.id,
                              comment: commentCtrl.text,
                            );
                            if (success) {
                              apptProv.fetchAppointments();
                              messenger.showSnackBar(
                                SnackBar(content: Text('Case assigned to Dr. $docName')),
                              );
                            }
                          },
                    child: const Text('Assign Case to Doctor'),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final apptProvider = Provider.of<AppointmentProvider>(context);
    final unassigned = apptProvider.appointments.where((a) => a.status == 'SUBMITTED_TO_ADMIN').toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Triage & Case Assignment'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => apptProvider.fetchAppointments(),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => apptProvider.fetchAppointments(),
        child: apptProvider.isLoading
            ? const Center(child: CircularProgressIndicator())
            : unassigned.isEmpty
                ? const EmptyStateWidget(
                    title: 'Triage Queue Clear',
                    message: 'No pending unassigned patient requests in the triage queue.',
                    icon: Icons.check_circle_outline,
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: unassigned.length,
                    itemBuilder: (context, index) {
                      final appt = unassigned[index];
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
                                      'Patient: ${appt.patientName ?? "Patient ID #${appt.patientId}"}',
                                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                                    ),
                                  ),
                                  StatusChip(status: appt.status),
                                ],
                              ),
                              const Divider(height: 20),
                              Text('Health Reason: ${appt.condition ?? appt.symptoms ?? "N/A"}',
                                  style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primaryTeal)),
                              const SizedBox(height: 4),
                              Text('Suffering Duration: ${appt.sufferingDays ?? "Not specified"}',
                                  style: const TextStyle(fontWeight: FontWeight.w600, color: Colors.deepOrange)),
                              const SizedBox(height: 4),
                              Text('Symptoms: ${appt.symptoms ?? "N/A"}'),
                              const SizedBox(height: 4),
                              Text('Severity: ${appt.severity}',
                                  style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.orange)),
                              const SizedBox(height: 4),
                              Text('Requested Slot: ${DateFormatter.formatDate(appt.preferredDate)} at ${appt.preferredTime}'),
                              const SizedBox(height: 14),

                              ElevatedButton.icon(
                                onPressed: () => _showAssignModal(appt),
                                icon: const Icon(Icons.alt_route),
                                label: const Text('Review Case & Assign Doctor'),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
      ),
    );
  }
}
