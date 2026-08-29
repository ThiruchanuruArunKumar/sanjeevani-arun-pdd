import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/record_provider.dart';
import '../../widgets/prescription_card.dart';
import '../../widgets/empty_state.dart';
import 'prescription_detail_screen.dart';

class PatientPrescriptionsScreen extends StatefulWidget {
  const PatientPrescriptionsScreen({super.key});

  @override
  State<PatientPrescriptionsScreen> createState() => _PatientPrescriptionsScreenState();
}

class _PatientPrescriptionsScreenState extends State<PatientPrescriptionsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<RecordProvider>(context, listen: false).fetchPrescriptions();
    });
  }

  @override
  Widget build(BuildContext context) {
    final recordProvider = Provider.of<RecordProvider>(context);
    final prescriptions = recordProvider.prescriptions;

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Prescriptions'),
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
            : prescriptions.isEmpty
                ? const EmptyStateWidget(
                    title: 'No Prescriptions Found',
                    message: 'Your prescribed medication records will appear here after consultation.',
                    icon: Icons.medication_outlined,
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: prescriptions.length,
                    itemBuilder: (context, index) {
                      final presc = prescriptions[index];
                      return PrescriptionCard(
                        prescription: presc,
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => PrescriptionDetailScreen(recordId: presc.medicalRecordId),
                            ),
                          );
                        },
                      );
                    },
                  ),
      ),
    );
  }
}
