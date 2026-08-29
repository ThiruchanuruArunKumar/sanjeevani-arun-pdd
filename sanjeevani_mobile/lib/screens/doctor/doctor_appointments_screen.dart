import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/appointment.dart';
import '../../providers/appointment_provider.dart';
import '../../utils/constants.dart';
import '../../utils/date_formatter.dart';
import '../../widgets/status_chip.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/custom_text_field.dart';
import 'create_consultation_screen.dart';

class DoctorAppointmentsScreen extends StatefulWidget {
  const DoctorAppointmentsScreen({super.key});

  @override
  State<DoctorAppointmentsScreen> createState() => _DoctorAppointmentsScreenState();
}

class _DoctorAppointmentsScreenState extends State<DoctorAppointmentsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<AppointmentProvider>(context, listen: false).fetchAppointments();
    });
  }

  void _showAcceptDialog(AppointmentModel appt) {
    // Parse ISO date string e.g. "2026-08-24T00:00:00.000Z" -> "2026-08-24"
    String initialDateStr = appt.preferredDate ?? '';
    if (initialDateStr.contains('T')) {
      initialDateStr = initialDateStr.split('T')[0];
    }
    if (initialDateStr.isEmpty) {
      final now = DateTime.now();
      initialDateStr = "${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}";
    }

    String selectedDateStr = initialDateStr;
    String selectedTimeSlot = (appt.preferredTime != null && appt.preferredTime!.isNotEmpty)
        ? appt.preferredTime!
        : '10:00 AM';

    final timeOptions = [
      'NOW (Emergency)',
      ...AppConstants.appointmentTimes,
    ];
    if (!timeOptions.contains(selectedTimeSlot)) {
      timeOptions.insert(0, selectedTimeSlot);
    }

    final instructionsCtrl = TextEditingController(text: 'Please arrive 10 minutes prior to consultation.');

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (dialogCtx, setDialogState) {
          return AlertDialog(
            title: Text('Accept & Schedule Case #${appt.id}'),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Patient: ${appt.patientName ?? "Patient"}', style: const TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 16),

                  // 1. Confirmed Date Picker Field
                  const Text('Confirmed Date', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppTheme.textPrimary)),
                  const SizedBox(height: 6),
                  InkWell(
                    onTap: () async {
                      final now = DateTime.now();
                      DateTime initialDate = now;
                      try {
                        initialDate = DateTime.parse(selectedDateStr);
                      } catch (_) {}

                      final picked = await showDatePicker(
                        context: dialogCtx,
                        initialDate: initialDate,
                        firstDate: now.subtract(const Duration(days: 30)),
                        lastDate: now.add(const Duration(days: 90)),
                      );
                      if (picked != null) {
                        setDialogState(() {
                          selectedDateStr =
                              "${picked.year}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}";
                        });
                      }
                    },
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.grey.shade400),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.calendar_month, color: AppTheme.primaryTeal, size: 20),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              selectedDateStr,
                              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                            ),
                          ),
                          const Icon(Icons.arrow_drop_down, color: AppTheme.primaryTeal),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // 2. Confirmed Time Slot Dropdown Picker
                  const Text('Confirmed Time Slot', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppTheme.textPrimary)),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    value: selectedTimeSlot,
                    isExpanded: true,
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.access_time, color: AppTheme.primaryTeal, size: 20),
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    items: timeOptions.map((slot) {
                      return DropdownMenuItem(
                        value: slot,
                        child: Text(slot, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) {
                        setDialogState(() {
                          selectedTimeSlot = val;
                        });
                      }
                    },
                  ),

                  const SizedBox(height: 16),

                  // 3. Patient Instructions Field
                  CustomTextField(
                    controller: instructionsCtrl,
                    label: 'Patient Instructions',
                    prefixIcon: Icons.notes,
                    maxLines: 2,
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel'),
              ),
              ElevatedButton(
                onPressed: () async {
                  Navigator.pop(ctx);
                  final apptProvider = Provider.of<AppointmentProvider>(context, listen: false);
                  final success = await apptProvider.doctorRespondAssignment(
                    appt.id,
                    action: 'ACCEPT',
                    scheduledDate: selectedDateStr,
                    scheduledTime: selectedTimeSlot,
                    meetingInstructions: instructionsCtrl.text,
                  );
                  if (mounted && success) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Appointment accepted and scheduled!')),
                    );
                  }
                },
                child: const Text('Confirm Schedule'),
              ),
            ],
          );
        },
      ),
    );
  }

  void _showRejectDialog(AppointmentModel appt) {
    final reasonCtrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Decline Assignment #${appt.id}'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Are you sure you want to decline this patient assignment?'),
            const SizedBox(height: 12),
            TextField(
              controller: reasonCtrl,
              decoration: const InputDecoration(hintText: 'Reason for declining...'),
              maxLines: 2,
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Back')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent),
            onPressed: () async {
              Navigator.pop(ctx);
              final apptProvider = Provider.of<AppointmentProvider>(context, listen: false);
              final success = await apptProvider.doctorRespondAssignment(
                appt.id,
                action: 'REJECT',
                comment: reasonCtrl.text,
              );
              if (mounted && success) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Assignment declined.')),
                );
              }
            },
            child: const Text('Decline'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final apptProvider = Provider.of<AppointmentProvider>(context);
    final appointments = apptProvider.appointments;

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Assigned Cases'),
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
            : appointments.isEmpty
                ? const EmptyStateWidget(
                    title: 'No Assigned Cases',
                    message: 'No patient cases assigned to your queue at this moment.',
                    icon: Icons.assignment_turned_in_outlined,
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: appointments.length,
                    itemBuilder: (context, index) {
                      final appt = appointments[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 14),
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
                              Text('Symptoms: ${appt.symptoms ?? appt.condition ?? "N/A"}'),
                              const SizedBox(height: 4),
                              Text('Severity: ${appt.severity}', style: const TextStyle(fontWeight: FontWeight.w600)),
                              const SizedBox(height: 4),
                              Text('Requested: ${DateFormatter.formatDate(appt.preferredDate)} at ${appt.preferredTime}'),

                              const SizedBox(height: 12),

                              // Doctor Action Buttons
                              if (appt.status == 'DOCTOR_ASSIGNED') ...[
                                Row(
                                  children: [
                                    Expanded(
                                      child: OutlinedButton(
                                        onPressed: () => _showRejectDialog(appt),
                                        style: OutlinedButton.styleFrom(foregroundColor: Colors.redAccent),
                                        child: const Text('Decline'),
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: ElevatedButton(
                                        onPressed: () => _showAcceptDialog(appt),
                                        child: const Text('Accept & Schedule'),
                                      ),
                                    ),
                                  ],
                                ),
                              ] else if (appt.status == 'CONFIRMED' || appt.status == 'SCHEDULED') ...[
                                SizedBox(
                                  width: double.infinity,
                                  child: ElevatedButton.icon(
                                    icon: const Icon(Icons.edit_note),
                                    label: const Text('Write Consultation & Prescription'),
                                    onPressed: () {
                                      Navigator.push(
                                        context,
                                        MaterialPageRoute(
                                          builder: (_) => CreateConsultationScreen(appointment: appt),
                                        ),
                                      );
                                    },
                                  ),
                                ),
                              ],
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
