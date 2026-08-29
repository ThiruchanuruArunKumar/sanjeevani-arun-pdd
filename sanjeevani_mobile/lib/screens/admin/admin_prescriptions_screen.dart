import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../models/prescription.dart';
import '../../providers/record_provider.dart';
import '../../widgets/prescription_card.dart';
import '../../widgets/empty_state.dart';
import '../patient/prescription_detail_screen.dart';

class AdminPrescriptionsScreen extends StatefulWidget {
  const AdminPrescriptionsScreen({super.key});

  @override
  State<AdminPrescriptionsScreen> createState() => _AdminPrescriptionsScreenState();
}

class _AdminPrescriptionsScreenState extends State<AdminPrescriptionsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<RecordProvider>(context, listen: false).fetchPrescriptions();
    });
  }

  void _showApprovalDialog(PrescriptionModel presc, String action) {
    final notesCtrl = TextEditingController();
    final isApprove = action == 'APPROVED';

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('${isApprove ? "Approve" : "Reject"} Prescription #${presc.id}'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Doctor: Dr. ${presc.doctorName ?? "Doctor"}'),
            Text('Patient: ${presc.patientName ?? "Patient"}'),
            const SizedBox(height: 12),
            TextField(
              controller: notesCtrl,
              decoration: InputDecoration(
                labelText: 'Admin Review Notes',
                hintText: isApprove ? 'Prescription verified' : 'Requires dosage adjustment',
              ),
              maxLines: 2,
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: isApprove ? Colors.green : Colors.redAccent,
            ),
            onPressed: () async {
              Navigator.pop(ctx);
              final recProv = Provider.of<RecordProvider>(context, listen: false);
              final success = await recProv.approvePrescription(
                presc.id,
                action: action,
                adminNotes: notesCtrl.text,
              );
              if (mounted && success) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Prescription has been $action')),
                );
              }
            },
            child: Text(isApprove ? 'Confirm Approve' : 'Confirm Reject'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final recordProvider = Provider.of<RecordProvider>(context);
    final pendingRx = recordProvider.prescriptions.where((p) => p.status == 'PENDING_ADMIN_APPROVAL').toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Prescription Approvals'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => recordProvider.fetchPrescriptions(),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => recordProvider.fetchPrescriptions(),
        child: recordProvider.isLoading
            ? const Center(child: CircularProgressIndicator())
            : pendingRx.isEmpty
                ? const EmptyStateWidget(
                    title: 'No Pending Prescriptions',
                    message: 'All doctor prescriptions have been reviewed.',
                    icon: Icons.check_circle_outline,
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: pendingRx.length,
                    itemBuilder: (context, index) {
                      final presc = pendingRx[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              PrescriptionCard(
                                prescription: presc,
                                onTap: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => PrescriptionDetailScreen(recordId: presc.medicalRecordId),
                                    ),
                                  );
                                },
                              ),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  Expanded(
                                    child: OutlinedButton(
                                      onPressed: () => _showApprovalDialog(presc, 'REJECTED'),
                                      style: OutlinedButton.styleFrom(foregroundColor: Colors.redAccent),
                                      child: const Text('Reject'),
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: ElevatedButton(
                                      onPressed: () => _showApprovalDialog(presc, 'APPROVED'),
                                      style: ElevatedButton.styleFrom(backgroundColor: Colors.green),
                                      child: const Text('Approve'),
                                    ),
                                  ),
                                ],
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
