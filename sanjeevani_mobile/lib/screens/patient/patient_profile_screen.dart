import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../utils/constants.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class PatientProfileScreen extends StatefulWidget {
  const PatientProfileScreen({super.key});

  @override
  State<PatientProfileScreen> createState() => _PatientProfileScreenState();
}

class _PatientProfileScreenState extends State<PatientProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _fullNameController;
  late TextEditingController _phoneController;
  late TextEditingController _dobController;
  late TextEditingController _addressController;
  late TextEditingController _emergencyController;
  
  late String _selectedGender;
  late String _selectedBloodGroup;
  bool _isEditing = false;

  @override
  void initState() {
    super.initState();
    final user = Provider.of<AuthProvider>(context, listen: false).currentUser;
    final profile = user?.patientProfile;

    _fullNameController = TextEditingController(text: profile?.fullName ?? '');
    _phoneController = TextEditingController(text: profile?.phone ?? '');
    _dobController = TextEditingController(text: profile?.dob ?? '');
    _addressController = TextEditingController(text: profile?.address ?? '');
    _emergencyController = TextEditingController(text: profile?.emergencyContact ?? '');

    _selectedGender = (profile?.gender != null && AppConstants.genders.contains(profile!.gender))
        ? profile.gender
        : AppConstants.genders.first;

    _selectedBloodGroup = (profile?.bloodGroup != null && AppConstants.bloodGroups.contains(profile!.bloodGroup))
        ? profile.bloodGroup!
        : AppConstants.bloodGroups.first;
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _phoneController.dispose();
    _dobController.dispose();
    _addressController.dispose();
    _emergencyController.dispose();
    super.dispose();
  }

  void _handleSaveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final success = await authProvider.updateProfile({
      'fullName': _fullNameController.text,
      'phone': _phoneController.text,
      'dob': _dobController.text,
      'gender': _selectedGender,
      'address': _addressController.text,
      'emergencyContact': _emergencyController.text,
      'bloodGroup': _selectedBloodGroup,
    });

    if (!mounted) return;

    if (success) {
      setState(() => _isEditing = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile updated successfully!')),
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
    final profile = user?.patientProfile;

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Account Profile'),
        actions: [
          IconButton(
            icon: Icon(_isEditing ? Icons.close : Icons.edit),
            onPressed: () {
              setState(() => _isEditing = !_isEditing);
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            children: [
              // User Avatar Card
              Center(
                child: Column(
                  children: [
                    CircleAvatar(
                      radius: 40,
                      backgroundColor: AppTheme.primaryLight,
                      child: Text(
                        (profile?.fullName.isNotEmpty == true) ? profile!.fullName[0].toUpperCase() : 'P',
                        style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      profile?.fullName ?? 'Patient',
                      style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                    ),
                    Text(
                      user?.email ?? '',
                      style: const TextStyle(fontSize: 14, color: AppTheme.textSecondary),
                    ),
                    if (profile?.patientId != null) ...[
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryLight,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          profile!.patientId,
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.primaryTeal),
                        ),
                      ),
                    ],
                  ],
                ),
              ),

              const SizedBox(height: 24),

              CustomTextField(
                controller: _fullNameController,
                label: 'Full Name',
                prefixIcon: Icons.person_outline,
                readOnly: !_isEditing,
                validator: (val) => val == null || val.trim().isEmpty ? 'Name required' : null,
              ),

              CustomTextField(
                controller: _phoneController,
                label: 'Phone Number',
                prefixIcon: Icons.phone_outlined,
                readOnly: !_isEditing,
                validator: (val) => val == null || val.trim().isEmpty ? 'Phone required' : null,
              ),

              CustomTextField(
                controller: _dobController,
                label: 'Date of Birth (YYYY-MM-DD)',
                prefixIcon: Icons.calendar_today_outlined,
                readOnly: !_isEditing,
              ),

              if (_isEditing) ...[
                const Align(
                  alignment: Alignment.centerLeft,
                  child: Text('Gender', style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                ),
                const SizedBox(height: 6),
                DropdownButtonFormField<String>(
                  value: _selectedGender,
                  items: AppConstants.genders.map((g) => DropdownMenuItem(value: g, child: Text(g))).toList(),
                  onChanged: (val) => setState(() => _selectedGender = val!),
                  decoration: const InputDecoration(),
                ),
                const SizedBox(height: 14),

                const Align(
                  alignment: Alignment.centerLeft,
                  child: Text('Blood Group', style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                ),
                const SizedBox(height: 6),
                DropdownButtonFormField<String>(
                  value: _selectedBloodGroup,
                  items: AppConstants.bloodGroups.map((bg) => DropdownMenuItem(value: bg, child: Text(bg))).toList(),
                  onChanged: (val) => setState(() => _selectedBloodGroup = val!),
                  decoration: const InputDecoration(),
                ),
                const SizedBox(height: 14),
              ] else ...[
                CustomTextField(
                  controller: TextEditingController(text: _selectedGender),
                  label: 'Gender',
                  prefixIcon: Icons.wc_outlined,
                  readOnly: true,
                ),
                CustomTextField(
                  controller: TextEditingController(text: _selectedBloodGroup),
                  label: 'Blood Group',
                  prefixIcon: Icons.bloodtype_outlined,
                  readOnly: true,
                ),
              ],

              CustomTextField(
                controller: _addressController,
                label: 'Address',
                prefixIcon: Icons.home_outlined,
                readOnly: !_isEditing,
                maxLines: 2,
              ),

              CustomTextField(
                controller: _emergencyController,
                label: 'Emergency Contact',
                prefixIcon: Icons.contact_phone_outlined,
                readOnly: !_isEditing,
              ),

              if (_isEditing) ...[
                const SizedBox(height: 10),
                CustomButton(
                  text: 'Save Changes',
                  isLoading: authProvider.isLoading,
                  onPressed: _handleSaveProfile,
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
