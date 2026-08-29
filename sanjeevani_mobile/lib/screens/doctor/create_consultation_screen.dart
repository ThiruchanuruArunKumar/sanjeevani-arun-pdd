import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/appointment.dart';
import '../../models/prescription_item.dart';
import '../../providers/record_provider.dart';
import '../../utils/constants.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class CreateConsultationScreen extends StatefulWidget {
  final AppointmentModel appointment;

  const CreateConsultationScreen({super.key, required this.appointment});

  @override
  State<CreateConsultationScreen> createState() => _CreateConsultationScreenState();
}

class _CreateConsultationScreenState extends State<CreateConsultationScreen> {
  final _formKey = GlobalKey<FormState>();
  final _diagnosisController = TextEditingController();
  final _symptomsController = TextEditingController();
  final _notesController = TextEditingController();
  final _testsController = TextEditingController();
  final _followUpInstController = TextEditingController();
  final _followUpDateController = TextEditingController();

  final List<_MedicineInputItem> _medicineItems = [];

  @override
  void initState() {
    super.initState();
    _symptomsController.text = widget.appointment.symptoms ?? widget.appointment.condition ?? '';
    // Add default empty medicine item row
    _addMedicineRow();
  }

  @override
  void dispose() {
    _diagnosisController.dispose();
    _symptomsController.dispose();
    _notesController.dispose();
    _testsController.dispose();
    _followUpInstController.dispose();
    _followUpDateController.dispose();
    for (var item in _medicineItems) {
      item.dispose();
    }
    super.dispose();
  }

  void _addMedicineRow() {
    setState(() {
      _medicineItems.add(_MedicineInputItem());
    });
  }

  void _removeMedicineRow(int index) {
    if (_medicineItems.length > 1) {
      setState(() {
        _medicineItems[index].dispose();
        _medicineItems.removeAt(index);
      });
    }
  }

  Future<void> _pickFollowUpDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: now.add(const Duration(days: 7)),
      firstDate: now,
      lastDate: now.add(const Duration(days: 180)),
    );
    if (picked != null) {
      setState(() {
        _followUpDateController.text =
            "${picked.year}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}";
      });
    }
  }

  void _handleSubmitConsultation() async {
    if (!_formKey.currentState!.validate()) return;

    // Validate medicine items
    final List<PrescriptionItemModel> items = [];
    for (int i = 0; i < _medicineItems.length; i++) {
      final m = _medicineItems[i];
      if (m.nameController.text.trim().isNotEmpty) {
        items.add(
          PrescriptionItemModel(
            medicineName: m.nameController.text.trim(),
            dosage: m.selectedDosage,
            frequency: m.selectedFrequency,
            duration: m.selectedDuration,
            beforeFood: m.beforeFood,
            instructions: m.instructionsController.text.trim(),
          ),
        );
      }
    }

    final recordProvider = Provider.of<RecordProvider>(context, listen: false);
    final success = await recordProvider.createConsultation(
      appointmentId: widget.appointment.id,
      diagnosis: _diagnosisController.text,
      symptoms: _symptomsController.text,
      clinicalNotes: _notesController.text,
      tests: _testsController.text,
      followUpInstructions: _followUpInstController.text,
      followUpDate: _followUpDateController.text.isNotEmpty ? _followUpDateController.text : null,
      prescriptionItems: items,
    );

    if (!mounted) return;

    if (success) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (_) => AlertDialog(
          title: const Text('Consultation Saved'),
          content: Text(
            'Medical record and prescription submitted successfully.\n\n${items.isNotEmpty ? "Prescription has been sent to Administrator for final review." : ""}',
          ),
          actions: [
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context); // close dialog
                Navigator.pop(context); // return to cases list
              },
              child: const Text('OK'),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(recordProvider.errorMessage ?? 'Failed to save consultation'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final recordProvider = Provider.of<RecordProvider>(context);

    return Scaffold(
      appBar: AppBar(title: Text('Consultation: Patient ${widget.appointment.patientName ?? ""}')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 1. Clinical Diagnosis
              const Text(
                '1. Clinical Diagnosis & Findings',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
              ),
              const SizedBox(height: 12),

              CustomTextField(
                controller: _diagnosisController,
                label: 'Primary Diagnosis',
                hint: 'e.g. Acute Bronchitis / Viral Gastroenteritis',
                prefixIcon: Icons.medical_information,
                validator: (val) => val == null || val.trim().isEmpty ? 'Diagnosis is required' : null,
              ),

              CustomTextField(
                controller: _symptomsController,
                label: 'Observed Symptoms',
                hint: 'Patient presenting symptoms...',
                prefixIcon: Icons.sick_outlined,
                validator: (val) => val == null || val.trim().isEmpty ? 'Symptoms required' : null,
              ),

              CustomTextField(
                controller: _notesController,
                label: 'Clinical Notes',
                hint: 'Vitals, physical examination observations...',
                prefixIcon: Icons.note_alt_outlined,
                maxLines: 2,
              ),

              CustomTextField(
                controller: _testsController,
                label: 'Recommended Lab Tests (Optional)',
                hint: 'CBC, Lipid Profile, X-Ray Chest',
                prefixIcon: Icons.science_outlined,
              ),

              const SizedBox(height: 20),

              // 2. Prescription Builder
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    '2. Prescription Builder',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
                  ),
                  TextButton.icon(
                    onPressed: _addMedicineRow,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Add Medicine'),
                  ),
                ],
              ),
              const SizedBox(height: 8),

              ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: _medicineItems.length,
                itemBuilder: (context, index) {
                  final m = _medicineItems[index];
                  return Card(
                    margin: const EdgeInsets.only(bottom: 16),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Medicine #${index + 1}',
                                style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
                              ),
                              if (_medicineItems.length > 1)
                                IconButton(
                                  icon: const Icon(Icons.delete_outline, color: Colors.redAccent),
                                  onPressed: () => _removeMedicineRow(index),
                                ),
                            ],
                          ),
                          const Divider(),

                          CustomTextField(
                            controller: m.nameController,
                            label: 'Medicine Name',
                            hint: 'e.g. Amoxicillin 500mg / Paracetamol',
                            prefixIcon: Icons.medication_outlined,
                            validator: (val) {
                              if (index == 0 && (val == null || val.trim().isEmpty)) {
                                return 'Medicine name required';
                              }
                              return null;
                            },
                          ),

                          Row(
                            children: [
                              // Dosage dropdown
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text('Dosage', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                                    const SizedBox(height: 4),
                                    DropdownButtonFormField<String>(
                                      value: m.selectedDosage,
                                      items: AppConstants.medicineDosages
                                          .map((d) => DropdownMenuItem(value: d, child: Text(d, style: const TextStyle(fontSize: 12))))
                                          .toList(),
                                      onChanged: (val) => setState(() => m.selectedDosage = val!),
                                      decoration: const InputDecoration(contentPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 8)),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 10),

                              // Frequency dropdown
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text('Frequency', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                                    const SizedBox(height: 4),
                                    DropdownButtonFormField<String>(
                                      value: m.selectedFrequency,
                                      items: AppConstants.medicineFrequencies
                                          .map((f) => DropdownMenuItem(value: f, child: Text(f, style: const TextStyle(fontSize: 12))))
                                          .toList(),
                                      onChanged: (val) => setState(() => m.selectedFrequency = val!),
                                      decoration: const InputDecoration(contentPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 8)),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),

                          Row(
                            children: [
                              // Duration dropdown
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text('Duration', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                                    const SizedBox(height: 4),
                                    DropdownButtonFormField<String>(
                                      value: m.selectedDuration,
                                      items: AppConstants.medicineDurations
                                          .map((dur) => DropdownMenuItem(value: dur, child: Text(dur, style: const TextStyle(fontSize: 12))))
                                          .toList(),
                                      onChanged: (val) => setState(() => m.selectedDuration = val!),
                                      decoration: const InputDecoration(contentPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 8)),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 10),

                              // Before/After food toggle
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text('Food Timing', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                                    const SizedBox(height: 4),
                                    ChoiceChip(
                                      label: Text(m.beforeFood ? 'Before Food' : 'After Food'),
                                      selected: m.beforeFood,
                                      selectedColor: Colors.orange.shade100,
                                      onSelected: (val) => setState(() => m.beforeFood = val),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),

                          CustomTextField(
                            controller: m.instructionsController,
                            label: 'Dosage Instructions',
                            hint: 'e.g. Take with warm water at bedtime',
                            prefixIcon: Icons.assignment_outlined,
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),

              const SizedBox(height: 16),

              // 3. Follow-Up Plan
              const Text(
                '3. Follow-Up Plan',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
              ),
              const SizedBox(height: 12),

              CustomTextField(
                controller: _followUpDateController,
                label: 'Follow-Up Date (Optional)',
                hint: 'Select Date',
                prefixIcon: Icons.calendar_today,
                readOnly: true,
                onTap: _pickFollowUpDate,
              ),

              CustomTextField(
                controller: _followUpInstController,
                label: 'Follow-Up Instructions',
                hint: 'Return if symptoms worsen...',
                prefixIcon: Icons.note_outlined,
              ),

              const SizedBox(height: 20),

              CustomButton(
                text: 'Submit Consultation & Prescription',
                isLoading: recordProvider.isActionLoading,
                onPressed: _handleSubmitConsultation,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MedicineInputItem {
  final TextEditingController nameController = TextEditingController();
  final TextEditingController instructionsController = TextEditingController();
  String selectedDosage = '1 tablet';
  String selectedFrequency = 'Twice daily';
  String selectedDuration = '7 days';
  bool beforeFood = false;

  void dispose() {
    nameController.dispose();
    instructionsController.dispose();
  }
}
