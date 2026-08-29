import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../models/department.dart';
import '../../providers/auth_provider.dart';
import '../../providers/department_provider.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class RegisterDoctorScreen extends StatefulWidget {
  const RegisterDoctorScreen({super.key});

  @override
  State<RegisterDoctorScreen> createState() => _RegisterDoctorScreenState();
}

class _RegisterDoctorScreenState extends State<RegisterDoctorScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _fullNameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _qualController = TextEditingController();
  final _specController = TextEditingController();
  final _expController = TextEditingController();
  
  DepartmentModel? _selectedDepartment;

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<DepartmentProvider>(context, listen: false).fetchDepartments();
    });
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _fullNameController.dispose();
    _phoneController.dispose();
    _qualController.dispose();
    _specController.dispose();
    _expController.dispose();
    super.dispose();
  }

  void _handleRegister() async {
    if (!_formKey.currentState!.validate()) return;

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final success = await authProvider.registerDoctor(
      email: _emailController.text,
      password: _passwordController.text,
      fullName: _fullNameController.text,
      phone: _phoneController.text,
      qualification: _qualController.text,
      specialization: _specController.text,
      experience: int.tryParse(_expController.text) ?? 1,
      preferredDepartmentId: _selectedDepartment?.id,
    );

    if (!mounted) return;

    if (success) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (_) => AlertDialog(
          title: const Text('Doctor Registration Submitted'),
          content: const Text(
            'Your doctor account registration has been submitted successfully!\n\nPlease wait for the Hospital Administrator to verify your credentials and approve your account.',
          ),
          actions: [
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context); // close dialog
                Navigator.pop(context); // return to login
              },
              child: const Text('Back to Login'),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(authProvider.errorMessage ?? 'Registration failed'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final deptProvider = Provider.of<DepartmentProvider>(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Doctor Registration')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              CustomTextField(
                controller: _fullNameController,
                label: 'Full Name',
                hint: 'Dr. Arjun Kumar',
                prefixIcon: Icons.person_outline,
                validator: (val) => val == null || val.trim().isEmpty ? 'Full name is required' : null,
              ),

              CustomTextField(
                controller: _emailController,
                label: 'Email Address',
                hint: 'doctor@sanjeevani.com',
                prefixIcon: Icons.email_outlined,
                keyboardType: TextInputType.emailAddress,
                validator: (val) => val == null || !val.contains('@') ? 'Valid email required' : null,
              ),

              CustomTextField(
                controller: _passwordController,
                label: 'Password',
                hint: '••••••••',
                prefixIcon: Icons.lock_outline,
                obscureText: true,
                validator: (val) => val == null || val.length < 6 ? 'Password must be at least 6 characters' : null,
              ),

              CustomTextField(
                controller: _phoneController,
                label: 'Phone Number',
                hint: '9876543210',
                prefixIcon: Icons.phone_outlined,
                keyboardType: TextInputType.phone,
                validator: (val) => val == null || val.trim().isEmpty ? 'Phone number is required' : null,
              ),

              CustomTextField(
                controller: _qualController,
                label: 'Qualifications',
                hint: 'MD - Internal Medicine, MBBS',
                prefixIcon: Icons.school_outlined,
                validator: (val) => val == null || val.trim().isEmpty ? 'Qualifications required' : null,
              ),

              CustomTextField(
                controller: _specController,
                label: 'Specialization / Expertise',
                hint: 'Primary Health & Cardiology',
                prefixIcon: Icons.star_outline,
                validator: (val) => val == null || val.trim().isEmpty ? 'Specialization required' : null,
              ),

              CustomTextField(
                controller: _expController,
                label: 'Years of Experience',
                hint: '10',
                prefixIcon: Icons.work_outline,
                keyboardType: TextInputType.number,
                validator: (val) => val == null || val.trim().isEmpty ? 'Years of experience required' : null,
              ),

              const Text('Preferred Department', style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155))),
              const SizedBox(height: 6),
              deptProvider.isLoadingDepartments
                  ? const Center(child: CircularProgressIndicator())
                  : DropdownButtonFormField<DepartmentModel>(
                      value: _selectedDepartment,
                      hint: const Text('Select Department'),
                      items: deptProvider.departments
                          .map((d) => DropdownMenuItem(value: d, child: Text(d.name)))
                          .toList(),
                      onChanged: (val) => setState(() => _selectedDepartment = val),
                      decoration: const InputDecoration(),
                    ),
              const SizedBox(height: 20),

              CustomButton(
                text: 'Register as Doctor',
                isLoading: authProvider.isLoading,
                onPressed: _handleRegister,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
