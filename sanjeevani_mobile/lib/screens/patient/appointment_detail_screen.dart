import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/appointment_provider.dart';
import '../../utils/date_formatter.dart';
import '../../widgets/status_chip.dart';
import '../../widgets/custom_button.dart';
import 'prescription_detail_screen.dart';

class AppointmentDetailScreen extends StatefulWidget {
  final int appointmentId;

  const AppointmentDetailScreen({super.key, required this.appointmentId});

  @override
  State<AppointmentDetailScreen> createState() => _AppointmentDetailScreenState();
}

class _AppointmentDetailScreenState extends State<AppointmentDetailScreen> {
  final _cancelReasonController = TextEditingController();

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<AppointmentProvider>(context, listen: false)
          .fetchAppointmentDetail(widget.appointmentId);
    });
  }

  @override
  void dispose() {
    _cancelReasonController.dispose();
    super.dispose();
  }

  void _showCancelDialog() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Cancel Appointment'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Are you sure you want to cancel this appointment request?'),
            const SizedBox(height: 12),
            TextField(
              controller: _cancelReasonController,
              decoration: const InputDecoration(
                hintText: 'Reason for cancellation...',
                border: OutlineInputBorder(),
              ),
              maxLines: 2,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('No, Keep It'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent),
            onPressed: () async {
              Navigator.pop(context); // close dialog
              final apptProvider = Provider.of<AppointmentProvider>(context, listen: false);
              final success = await apptProvider.cancelAppointment(
                widget.appointmentId,
                reason: _cancelReasonController.text,
              );
              if (mounted && success) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Appointment cancelled successfully')),
                );
              }
            },
            child: const Text('Confirm Cancel'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final apptProvider = Provider.of<AppointmentProvider>(context);
    final appt = apptProvider.selectedAppointment;
    final history = apptProvider.selectedHistory;
    final medicalRecordId = apptProvider.selectedMedicalRecordId;

    return Scaffold(
      appBar: AppBar(title: Text('Case #${widget.appointmentId}')),
      body: apptProvider.isLoading
          ? const Center(child: CircularProgressIndicator())
          : appt == null
              ? const Center(child: Text('Appointment not found'))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Header Card
                      Card(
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
                                      appt.condition ?? appt.symptoms ?? 'Consultation',
                                      style: const TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                        color: AppTheme.textPrimary,
                                      ),
                                    ),
                                  ),
                                  StatusChip(status: appt.status),
                                ],
                              ),
                              const Divider(height: 24),

                              _DetailRow(
                                icon: Icons.medical_services_outlined,
                                label: 'Department',
                                value: appt.departmentName ?? 'Pending Department Triage',
                              ),
                              const SizedBox(height: 10),
                              _DetailRow(
                                icon: Icons.person_outline,
                                label: 'Assigned Doctor',
                                value: appt.doctorName != null && appt.doctorName!.isNotEmpty
                                    ? 'Dr. ${appt.doctorName}'
                                    : 'Awaiting Administrator Triage',
                              ),
                              const SizedBox(height: 10),
                              _DetailRow(
                                icon: Icons.calendar_today_outlined,
                                label: 'Appointment Date',
                                value: DateFormatter.formatDate(appt.effectiveDate),
                              ),
                              const SizedBox(height: 10),
                              _DetailRow(
                                icon: Icons.access_time_outlined,
                                label: 'Appointment Time',
                                value: appt.effectiveTime,
                              ),
                              const SizedBox(height: 10),
                              _DetailRow(
                                icon: Icons.warning_amber_outlined,
                                label: 'Severity Level',
                                value: appt.severity,
                              ),
                              if (appt.meetingInstructions != null && appt.meetingInstructions!.isNotEmpty) ...[
                                const SizedBox(height: 10),
                                _DetailRow(
                                  icon: Icons.info_outline,
                                  label: 'Instructions',
                                  value: appt.meetingInstructions!,
                                ),
                              ],
                              if (appt.cancelReason != null && appt.cancelReason!.isNotEmpty) ...[
                                const SizedBox(height: 10),
                                _DetailRow(
                                  icon: Icons.cancel_outlined,
                                  label: 'Cancel Reason',
                                  value: appt.cancelReason!,
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),

                      const SizedBox(height: 24),

                      // View Medical Record / Prescription Link if available
                      if (medicalRecordId != null) ...[
                        CustomButton(
                          text: 'View Consultation & Prescription',
                          icon: Icons.medication_outlined,
                          onPressed: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => PrescriptionDetailScreen(recordId: medicalRecordId),
                              ),
                            );
                          },
                        ),
                        const SizedBox(height: 24),
                      ],

                      // Status Timeline History
                      const Text(
                        'Case Progress History',
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                      ),
                      const SizedBox(height: 12),

                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: history.isEmpty
                              ? const Text('No history entries available.', style: TextStyle(color: Colors.grey))
                              : ListView.separated(
                                  shrinkWrap: true,
                                  physics: const NeverScrollableScrollPhysics(),
                                  itemCount: history.length,
                                  separatorBuilder: (_, __) => const Divider(height: 20),
                                  itemBuilder: (context, index) {
                                    final h = history[index];
                                    return Row(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.all(6),
                                          decoration: BoxDecoration(
                                            color: AppTheme.primaryLight,
                                            shape: BoxShape.circle,
                                          ),
                                          child: const Icon(Icons.check_circle_outline,
                                              size: 20, color: AppTheme.primaryTeal),
                                        ),
                                        const SizedBox(width: 12),
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Row(
                                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                                children: [
                                                  StatusChip(status: h.newStatus),
                                                  Text(
                                                    DateFormatter.formatDateTime(h.createdAt),
                                                    style: const TextStyle(fontSize: 11, color: Colors.grey),
                                                  ),
                                                ],
                                              ),
                                              const SizedBox(height: 4),
                                              Text(
                                                'Changed by ${h.changerTitle ?? h.changerRole ?? 'System'}',
                                                style: const TextStyle(
                                                    fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF475569)),
                                              ),
                                              if (h.comment != null && h.comment!.isNotEmpty) ...[
                                                const SizedBox(height: 2),
                                                Text(
                                                  h.comment!,
                                                  style: const TextStyle(fontSize: 13, color: Color(0xFF1E293B)),
                                                ),
                                              ],
                                            ],
                                          ),
                                        ),
                                      ],
                                    );
                                  },
                                ),
                        ),
                      ),

                      const SizedBox(height: 24),

                      // Cancel Action Button
                      if (appt.status != 'COMPLETED' && appt.status != 'CANCELLED') ...[
                        CustomButton(
                          text: 'Cancel Appointment Request',
                          isOutlined: true,
                          backgroundColor: Colors.red.shade50,
                          onPressed: _showCancelDialog,
                        ),
                      ],
                    ],
                  ),
                ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _DetailRow({required this.icon, required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 20, color: AppTheme.primaryTeal),
        const SizedBox(width: 10),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
            const SizedBox(height: 2),
            Text(
              value,
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
            ),
          ],
        ),
      ],
    );
  }
}
