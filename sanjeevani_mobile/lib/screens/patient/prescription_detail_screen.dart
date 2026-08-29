import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/record_provider.dart';
import '../../utils/date_formatter.dart';
import '../../widgets/status_chip.dart';

class PrescriptionDetailScreen extends StatefulWidget {
  final int recordId;

  const PrescriptionDetailScreen({super.key, required this.recordId});

  @override
  State<PrescriptionDetailScreen> createState() => _PrescriptionDetailScreenState();
}

class _PrescriptionDetailScreenState extends State<PrescriptionDetailScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<RecordProvider>(context, listen: false).fetchRecordDetail(widget.recordId);
    });
  }

  @override
  Widget build(BuildContext context) {
    final recordProvider = Provider.of<RecordProvider>(context);
    final record = recordProvider.selectedRecord;

    return Scaffold(
      appBar: AppBar(title: const Text('Prescription & Medical Record')),
      body: recordProvider.isLoading
          ? const Center(child: CircularProgressIndicator())
          : record == null
              ? const Center(child: Text('Medical record not found'))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Diagnosis Header Card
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
                                      record.diagnosis,
                                      style: const TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                        color: AppTheme.textPrimary,
                                      ),
                                    ),
                                  ),
                                  if (record.prescription != null)
                                    StatusChip(status: record.prescription!.status),
                                ],
                              ),
                              const Divider(height: 24),
                              Row(
                                children: [
                                  const Icon(Icons.person_outline, size: 18, color: AppTheme.primaryTeal),
                                  const SizedBox(width: 8),
                                  Text(
                                    'Doctor: Dr. ${record.doctorName ?? 'Specialist'}',
                                    style: const TextStyle(fontWeight: FontWeight.w600),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Icon(Icons.medical_services_outlined, size: 18, color: AppTheme.primaryTeal),
                                  const SizedBox(width: 8),
                                  Text('Department: ${record.departmentName ?? 'General'}'),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Icon(Icons.calendar_today_outlined, size: 18, color: AppTheme.primaryTeal),
                                  const SizedBox(width: 8),
                                  Text('Date: ${DateFormatter.formatDate(record.createdAt)}'),
                                ],
                              ),
                              if (record.prescription?.adminNotes != null &&
                                  record.prescription!.adminNotes!.isNotEmpty) ...[
                                const SizedBox(height: 12),
                                Container(
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: Colors.amber.shade50,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: Colors.amber.shade300),
                                  ),
                                  child: Row(
                                    children: [
                                      const Icon(Icons.admin_panel_settings_outlined, color: Colors.amber),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: Text(
                                          'Admin Note: ${record.prescription!.adminNotes}',
                                          style: const TextStyle(fontSize: 12, color: Colors.black87),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),

                      const SizedBox(height: 24),

                      // Clinical Notes & Tests Section
                      if (record.clinicalNotes != null && record.clinicalNotes!.isNotEmpty) ...[
                        const Text(
                          'Clinical Observations & Notes',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                        ),
                        const SizedBox(height: 8),
                        Card(
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Text(record.clinicalNotes!),
                          ),
                        ),
                        const SizedBox(height: 20),
                      ],

                      if (record.tests != null && record.tests!.isNotEmpty) ...[
                        const Text(
                          'Recommended Lab Tests',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                        ),
                        const SizedBox(height: 8),
                        Card(
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Text(record.tests!),
                          ),
                        ),
                        const SizedBox(height: 20),
                      ],

                      // Prescribed Medications List
                      const Text(
                        'Prescribed Medications',
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                      ),
                      const SizedBox(height: 12),

                      if (record.prescriptionItems.isEmpty)
                        const Card(
                          child: Padding(
                            padding: EdgeInsets.all(16),
                            child: Text('No prescription items recorded for this consultation.'),
                          ),
                        )
                      else
                        ListView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: record.prescriptionItems.length,
                          itemBuilder: (context, index) {
                            final item = record.prescriptionItems[index];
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
                                        Text(
                                          item.medicineName,
                                          style: const TextStyle(
                                            fontSize: 17,
                                            fontWeight: FontWeight.bold,
                                            color: AppTheme.primaryTeal,
                                          ),
                                        ),
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                          decoration: BoxDecoration(
                                            color: item.beforeFood ? Colors.orange.shade50 : Colors.blue.shade50,
                                            borderRadius: BorderRadius.circular(12),
                                            border: Border.all(
                                                color: item.beforeFood ? Colors.orange.shade300 : Colors.blue.shade300),
                                          ),
                                          child: Text(
                                            item.beforeFood ? 'Before Food' : 'After Food',
                                            style: TextStyle(
                                              fontSize: 11,
                                              fontWeight: FontWeight.bold,
                                              color: item.beforeFood ? Colors.orange.shade800 : Colors.blue.shade800,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const Divider(height: 20),
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        _MedInfoColumn(title: 'Dosage', value: item.dosage),
                                        _MedInfoColumn(title: 'Frequency', value: item.frequency),
                                        _MedInfoColumn(title: 'Duration', value: item.duration),
                                      ],
                                    ),
                                    if (item.instructions != null && item.instructions!.isNotEmpty) ...[
                                      const SizedBox(height: 10),
                                      Container(
                                        width: double.infinity,
                                        padding: const EdgeInsets.all(10),
                                        decoration: BoxDecoration(
                                          color: Colors.grey.shade50,
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: Text(
                                          'Instructions: ${item.instructions}',
                                          style: const TextStyle(fontSize: 12, color: Color(0xFF475569)),
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            );
                          },
                        ),

                      if (record.followUpDate != null && record.followUpDate!.isNotEmpty) ...[
                        const SizedBox(height: 20),
                        Card(
                          color: const Color(0xFFE0F2FE),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Row(
                              children: [
                                const Icon(Icons.event_repeat, color: Color(0xFF0284C7)),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'Follow-Up Appointment Date',
                                        style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0369A1)),
                                      ),
                                      Text(
                                        DateFormatter.formatDate(record.followUpDate),
                                        style: const TextStyle(color: Color(0xFF0284C7)),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
    );
  }
}

class _MedInfoColumn extends StatelessWidget {
  final String title;
  final String value;

  const _MedInfoColumn({required this.title, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary)),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
        ),
      ],
    );
  }
}
