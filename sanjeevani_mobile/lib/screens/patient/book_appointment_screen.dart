import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/appointment_provider.dart';
import '../../utils/constants.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class BookAppointmentScreen extends StatefulWidget {
  const BookAppointmentScreen({super.key});

  @override
  State<BookAppointmentScreen> createState() => _BookAppointmentScreenState();
}

class _BookAppointmentScreenState extends State<BookAppointmentScreen> {
  final _formKey = GlobalKey<FormState>();
  final _conditionController = TextEditingController();
  final _symptomsController = TextEditingController();
  final _sufferingDaysController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _dateController = TextEditingController();

  String _selectedSeverity = 'MEDIUM';
  String _selectedTime = '10:00 AM';

  @override
  void dispose() {
    _conditionController.dispose();
    _symptomsController.dispose();
    _sufferingDaysController.dispose();
    _descriptionController.dispose();
    _dateController.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: now,
      firstDate: now,
      lastDate: now.add(const Duration(days: 90)),
    );
    if (picked != null) {
      setState(() {
        _dateController.text =
            "${picked.year}-${picked.month.toString().padLeft(2, '0')}-${picked.day.toString().padLeft(2, '0')}";
      });
    }
  }

  void _handleSubmit() async {
    if (!_formKey.currentState!.validate()) return;

    if (_dateController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select an appointment date')),
      );
      return;
    }

    final apptProvider = Provider.of<AppointmentProvider>(context, listen: false);
    final success = await apptProvider.bookAppointment(
      symptoms: _symptomsController.text,
      condition: _conditionController.text,
      sufferingDays: _sufferingDaysController.text,
      severity: _selectedSeverity,
      description: _descriptionController.text,
      preferredDate: _dateController.text,
      preferredTime: _selectedTime,
    );

    if (!mounted) return;

    if (success) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (_) => AlertDialog(
          title: const Text('Appointment Requested'),
          content: Text(
            'Your appointment request for ${_dateController.text} at $_selectedTime has been submitted to the Hospital Administrator.\n\nThe admin will review your health reason and assign the appropriate department and doctor.',
          ),
          actions: [
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context); // close dialog
                Navigator.pop(context); // return to home
              },
              child: const Text('OK'),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(apptProvider.errorMessage ?? 'Failed to book appointment'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final apptProvider = Provider.of<AppointmentProvider>(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Book Appointment')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 1. Health Reason & Symptoms
              const Text(
                '1. Health Reason & Symptoms',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
              ),
              const SizedBox(height: 12),

              CustomTextField(
                controller: _conditionController,
                label: 'Health Reason / Problem',
                hint: 'e.g. High fever, Chest congestion, Severe Joint Pain',
                prefixIcon: Icons.health_and_safety_outlined,
                validator: (val) => val == null || val.trim().isEmpty ? 'Please enter health reason' : null,
              ),

              CustomTextField(
                controller: _symptomsController,
                label: 'Specific Symptoms',
                hint: 'e.g. Chills, Headache, Fatigue',
                prefixIcon: Icons.sick_outlined,
                validator: (val) => val == null || val.trim().isEmpty ? 'Please list symptoms' : null,
              ),

              CustomTextField(
                controller: _sufferingDaysController,
                label: 'How many days are you suffering like this?',
                hint: 'e.g. 3 days, 1 week, 2 days',
                prefixIcon: Icons.timer_outlined,
                validator: (val) => val == null || val.trim().isEmpty ? 'Please enter suffering duration' : null,
              ),

              const Text('Severity Level', style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155))),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                value: _selectedSeverity,
                items: AppConstants.severities
                    .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                    .toList(),
                onChanged: (val) => setState(() => _selectedSeverity = val!),
                decoration: const InputDecoration(),
              ),
              const SizedBox(height: 20),

              // 2. Appointment Schedule Selection
              const Text(
                '2. Preferred Schedule',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
              ),
              const SizedBox(height: 8),
              InkWell(
                onTap: _pickDate,
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppTheme.primaryTeal.withOpacity(0.5)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.calendar_month, color: AppTheme.primaryTeal),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          _dateController.text.isNotEmpty
                              ? _dateController.text
                              : 'Tap to select date (YYYY-MM-DD)',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: _dateController.text.isNotEmpty ? FontWeight.bold : FontWeight.w500,
                            color: _dateController.text.isNotEmpty ? AppTheme.textPrimary : Colors.grey.shade600,
                          ),
                        ),
                      ),
                      const Icon(Icons.arrow_drop_down, color: AppTheme.primaryTeal),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),

              const Text(
                'Preferred Time Slot',
                style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155)),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: AppConstants.appointmentTimes.map((slot) {
                  final isSelected = slot == _selectedTime;
                  return ChoiceChip(
                    label: Text(
                      slot,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: isSelected ? Colors.white : AppTheme.textPrimary,
                      ),
                    ),
                    selected: isSelected,
                    selectedColor: AppTheme.primaryTeal,
                    backgroundColor: Colors.grey.shade100,
                    checkmarkColor: Colors.white,
                    onSelected: (selected) {
                      if (selected) {
                        setState(() {
                          _selectedTime = slot;
                        });
                      }
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: 20),

              // 3. Additional Details
              const Text(
                '3. Additional Details & History',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
              ),
              const SizedBox(height: 8),
              CustomTextField(
                controller: _descriptionController,
                label: 'Additional Notes / Medical History',
                hint: 'Provide history, current medications, or pre-existing conditions...',
                prefixIcon: Icons.notes_outlined,
                maxLines: 3,
              ),

              const SizedBox(height: 16),
              CustomButton(
                text: 'Confirm & Submit to Hospital Admin',
                isLoading: apptProvider.isActionLoading,
                onPressed: _handleSubmit,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
