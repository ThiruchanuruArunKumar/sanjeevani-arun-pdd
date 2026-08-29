import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class DoctorProfileScreen extends StatefulWidget {
  const DoctorProfileScreen({super.key});

  @override
  State<DoctorProfileScreen> createState() => _DoctorProfileScreenState();
}

class _DoctorProfileScreenState extends State<DoctorProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _fullNameController;
  late TextEditingController _phoneController;
  late TextEditingController _qualController;
  late TextEditingController _specController;
  late TextEditingController _expController;
  bool _isEditing = false;

  @override
  void initState() {
    super.initState();
    final user = Provider.of<AuthProvider>(context, listen: false).currentUser;
    final profile = user?.doctorProfile;

    _fullNameController = TextEditingController(text: profile?.fullName ?? '');
    _phoneController = TextEditingController(text: profile?.phone ?? '');
    _qualController = TextEditingController(text: profile?.qualification ?? '');
    _specController = TextEditingController(text: profile?.specialization ?? '');
    _expController = TextEditingController(text: (profile?.experience ?? 0).toString());
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _phoneController.dispose();
    _qualController.dispose();
    _specController.dispose();
    _expController.dispose();
    super.dispose();
  }

  void _handleSave() async {
    if (!_formKey.currentState!.validate()) return;

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final success = await authProvider.updateProfile({
      'fullName': _fullNameController.text,
      'phone': _phoneController.text,
      'qualification': _qualController.text,
      'specialization': _specController.text,
      'experience': int.tryParse(_expController.text) ?? 0,
    });

    if (!mounted) return;

    if (success) {
      setState(() => _isEditing = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Doctor profile updated!')),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(authProvider.errorMessage ?? 'Update failed'),
          backgroundColor: Colors.redAccent,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = Provider.of<AuthProvider>(context);
    final user = authProvider.currentUser;
    final profile = user?.doctorProfile;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Doctor Profile'),
        actions: [
          IconButton(
            icon: Icon(_isEditing ? Icons.close : Icons.edit),
            onPressed: () => setState(() => _isEditing = !_isEditing),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              CircleAvatar(
                radius: 40,
                backgroundColor: AppTheme.primaryLight,
                child: const Icon(Icons.medical_services_outlined, size: 40, color: AppTheme.primaryTeal),
              ),
              const SizedBox(height: 10),
              Text(
                'Dr. ${profile?.fullName ?? "Doctor"}',
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              Text(user?.email ?? '', style: const TextStyle(color: Colors.grey)),
              if (profile?.departmentName != null) ...[
                const SizedBox(height: 6),
                Chip(label: Text('Department: ${profile!.departmentName}')),
              ],

              const SizedBox(height: 24),

              CustomTextField(
                controller: _fullNameController,
                label: 'Full Name',
                prefixIcon: Icons.person_outline,
                readOnly: !_isEditing,
              ),

              CustomTextField(
                controller: _phoneController,
                label: 'Phone Number',
                prefixIcon: Icons.phone_outlined,
                readOnly: !_isEditing,
              ),

              CustomTextField(
                controller: _qualController,
                label: 'Qualifications',
                prefixIcon: Icons.school_outlined,
                readOnly: !_isEditing,
              ),

              CustomTextField(
                controller: _specController,
                label: 'Specialization',
                prefixIcon: Icons.star_outline,
                readOnly: !_isEditing,
              ),

              CustomTextField(
                controller: _expController,
                label: 'Years of Experience',
                prefixIcon: Icons.work_outline,
                keyboardType: TextInputType.number,
                readOnly: !_isEditing,
              ),

              if (_isEditing) ...[
                const SizedBox(height: 10),
                CustomButton(
                  text: 'Save Changes',
                  isLoading: authProvider.isLoading,
                  onPressed: _handleSave,
                ),
              ],

              const SizedBox(height: 24),
              CustomButton(
                text: 'Sign Out',
                isOutlined: true,
                icon: Icons.logout,
                onPressed: () => authProvider.logout(),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
