import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../models/department.dart';
import '../../models/doctor.dart';
import '../../providers/appointment_provider.dart';
import '../../providers/department_provider.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class SosScreen extends StatefulWidget {
  const SosScreen({super.key});

  @override
  State<SosScreen> createState() => _SosScreenState();
}

class _SosScreenState extends State<SosScreen> {
  final _formKey = GlobalKey<FormState>();
  final _symptomsController = TextEditingController();

  DepartmentModel? _selectedDepartment;
  DoctorModel? _selectedDoctor;

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      final deptProvider = Provider.of<DepartmentProvider>(context, listen: false);
      deptProvider.fetchDepartments();
    });
  }

  @override
  void dispose() {
    _symptomsController.dispose();
    super.dispose();
  }

  void _handleTriggerSos() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedDepartment == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a department for emergency routing')),
      );
      return;
    }

    final apptProvider = Provider.of<AppointmentProvider>(context, listen: false);
    final success = await apptProvider.requestSos(
      symptoms: _symptomsController.text,
      departmentId: _selectedDepartment!.id,
      doctorId: _selectedDoctor?.id,
    );

    if (!mounted) return;

    if (success) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (_) => AlertDialog(
          title: const Row(
            children: [
              Icon(Icons.warning_amber_rounded, color: Colors.red),
              SizedBox(width: 8),
              Text('SOS Dispatched!'),
            ],
          ),
          content: const Text(
            'Your emergency SOS triage request has been routed directly to the duty specialist.\n\nAn emergency notification has been sent to the doctor and hospital administrator immediately.',
          ),
          actions: [
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppTheme.statusCritical),
              onPressed: () {
                Navigator.pop(context); // close dialog
                Navigator.pop(context); // return to home
              },
              child: const Text('OK, Got It'),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(apptProvider.errorMessage ?? 'Failed to dispatch SOS'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final deptProvider = Provider.of<DepartmentProvider>(context);
    final apptProvider = Provider.of<AppointmentProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('EMERGENCY SOS'),
        backgroundColor: AppTheme.statusCritical,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF1F2),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFFECDD3)),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.local_hospital_sharp, size: 36, color: Color(0xFFE11D48)),
                    SizedBox(width: 14),
                    Expanded(
                      child: Text(
                        'Direct Doctor Bypass Triage\nUse only for urgent medical emergencies requiring immediate clinical attention.',
                        style: TextStyle(fontSize: 13, color: Color(0xFF9F1239), fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              CustomTextField(
                controller: _symptomsController,
                label: 'Describe Emergency Symptoms',
                hint: 'e.g. Severe chest pain, shortness of breath, acute trauma',
                prefixIcon: Icons.warning,
                maxLines: 3,
                validator: (val) => val == null || val.trim().isEmpty ? 'Please describe emergency symptoms' : null,
              ),

              const Text('Select Department', style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155))),
              const SizedBox(height: 6),
              deptProvider.isLoadingDepartments
                  ? const Center(child: CircularProgressIndicator())
                  : DropdownButtonFormField<DepartmentModel>(
                      value: _selectedDepartment,
                      hint: const Text('Choose Department'),
                      items: deptProvider.departments
                          .map((d) => DropdownMenuItem(value: d, child: Text(d.name)))
                          .toList(),
                      onChanged: (val) {
                        setState(() {
                          _selectedDepartment = val;
                          _selectedDoctor = null;
                        });
                        if (val != null) {
                          deptProvider.selectDepartment(val);
                          deptProvider.fetchDoctorsForSelectedDepartment();
                        }
                      },
                      decoration: const InputDecoration(),
                    ),

              if (_selectedDepartment != null) ...[
                const SizedBox(height: 16),
                const Text('Preferred On-Call Doctor (Optional)',
                    style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                const SizedBox(height: 6),
                deptProvider.isLoadingDoctors
                    ? const Center(child: CircularProgressIndicator())
                    : DropdownButtonFormField<DoctorModel>(
                        value: _selectedDoctor,
                        hint: const Text('First Available On-Call Doctor'),
                        items: deptProvider.doctorsInSelectedDept
                            .map((doc) => DropdownMenuItem(value: doc, child: Text('Dr. ${doc.fullName}')))
                            .toList(),
                        onChanged: (val) => setState(() => _selectedDoctor = val),
                        decoration: const InputDecoration(),
                      ),
              ],

              const SizedBox(height: 30),

              CustomButton(
                text: 'DISPATCH EMERGENCY SOS',
                icon: Icons.sos,
                backgroundColor: AppTheme.statusCritical,
                isLoading: apptProvider.isActionLoading,
                onPressed: _handleTriggerSos,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
