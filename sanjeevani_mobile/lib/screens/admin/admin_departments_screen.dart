import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/department_provider.dart';
import '../../widgets/empty_state.dart';

class AdminDepartmentsScreen extends StatefulWidget {
  const AdminDepartmentsScreen({super.key});

  @override
  State<AdminDepartmentsScreen> createState() => _AdminDepartmentsScreenState();
}

class _AdminDepartmentsScreenState extends State<AdminDepartmentsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      Provider.of<DepartmentProvider>(context, listen: false).fetchDepartments();
    });
  }

  @override
  Widget build(BuildContext context) {
    final deptProv = Provider.of<DepartmentProvider>(context);
    final depts = deptProv.departments;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Hospital Departments'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => deptProv.fetchDepartments(),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => deptProv.fetchDepartments(),
        child: deptProv.isLoadingDepartments
            ? const Center(child: CircularProgressIndicator())
            : depts.isEmpty
                ? const EmptyStateWidget(
                    title: 'No Departments Found',
                    message: 'Hospital clinical departments list.',
                    icon: Icons.local_hospital_outlined,
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: depts.length,
                    itemBuilder: (context, index) {
                      final d = depts[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          leading: CircleAvatar(
                            backgroundColor: const Color(0xFFE0F2F1),
                            child: Text(
                              d.name[0],
                              style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF00796B)),
                            ),
                          ),
                          title: Text(d.name, style: const TextStyle(fontWeight: FontWeight.bold)),
                          subtitle: Text(d.description ?? 'Clinical department'),
                          trailing: Chip(
                            label: Text(
                              d.isActive ? 'Active' : 'Inactive',
                              style: TextStyle(
                                fontSize: 11,
                                color: d.isActive ? Colors.green.shade800 : Colors.red.shade800,
                              ),
                            ),
                            backgroundColor: d.isActive ? Colors.green.shade50 : Colors.red.shade50,
                          ),
                        ),
                      );
                    },
                  ),
      ),
    );
  }
}
