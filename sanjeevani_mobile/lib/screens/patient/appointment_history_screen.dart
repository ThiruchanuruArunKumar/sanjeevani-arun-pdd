import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/appointment_provider.dart';
import '../../widgets/appointment_card.dart';
import '../../widgets/empty_state.dart';
import 'appointment_detail_screen.dart';
import 'book_appointment_screen.dart';

class AppointmentHistoryScreen extends StatefulWidget {
  const AppointmentHistoryScreen({super.key});

  @override
  State<AppointmentHistoryScreen> createState() => _AppointmentHistoryScreenState();
}

class _AppointmentHistoryScreenState extends State<AppointmentHistoryScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    Future.microtask(() {
      Provider.of<AppointmentProvider>(context, listen: false).fetchAppointments();
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final apptProvider = Provider.of<AppointmentProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Appointments'),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.white,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          tabs: [
            Tab(text: 'Upcoming (${apptProvider.upcomingAppointments.length})'),
            Tab(text: 'Completed (${apptProvider.completedAppointments.length})'),
            Tab(text: 'Cancelled (${apptProvider.cancelledAppointments.length})'),
          ],
        ),
      ),
      body: RefreshIndicator(
        onRefresh: () => apptProvider.fetchAppointments(),
        child: apptProvider.isLoading
            ? const Center(child: CircularProgressIndicator())
            : TabBarView(
                controller: _tabController,
                children: [
                  // Upcoming Tab
                  _buildAppointmentList(
                    context,
                    apptProvider.upcomingAppointments,
                    'No Upcoming Appointments',
                    'You currently have no active or scheduled appointments.',
                  ),
                  // Completed Tab
                  _buildAppointmentList(
                    context,
                    apptProvider.completedAppointments,
                    'No Completed Appointments',
                    'Your past completed consultation history will appear here.',
                  ),
                  // Cancelled Tab
                  _buildAppointmentList(
                    context,
                    apptProvider.cancelledAppointments,
                    'No Cancelled Appointments',
                    'No cancelled or declined appointment records.',
                  ),
                ],
              ),
      ),
    );
  }

  Widget _buildAppointmentList(
    BuildContext context,
    List appointments,
    String emptyTitle,
    String emptyMessage,
  ) {
    if (appointments.isEmpty) {
      return EmptyStateWidget(
        title: emptyTitle,
        message: emptyMessage,
        icon: Icons.calendar_month_outlined,
        buttonText: 'Book New Appointment',
        onButtonPressed: () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const BookAppointmentScreen()),
          );
        },
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: appointments.length,
      itemBuilder: (context, index) {
        final appt = appointments[index];
        return AppointmentCard(
          appointment: appt,
          onTap: () {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => AppointmentDetailScreen(appointmentId: appt.id),
              ),
            );
          },
        );
      },
    );
  }
}
