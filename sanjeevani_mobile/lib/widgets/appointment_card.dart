import 'package:flutter/material.dart';
import '../models/appointment.dart';
import '../utils/date_formatter.dart';
import 'status_chip.dart';

class AppointmentCard extends StatelessWidget {
  final AppointmentModel appointment;
  final VoidCallback onTap;

  const AppointmentCard({
    super.key,
    required this.appointment,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      appointment.condition ?? appointment.symptoms ?? 'General Consultation',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF1E293B),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  StatusChip(status: appointment.status),
                ],
              ),
              const Divider(height: 20),
              Row(
                children: [
                  const Icon(Icons.person_outline, size: 18, color: Color(0xFF00796B)),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      appointment.doctorName != null && appointment.doctorName!.isNotEmpty
                          ? 'Dr. ${appointment.doctorName}'
                          : (appointment.patientName != null ? 'Patient: ${appointment.patientName}' : 'Pending Doctor Assignment'),
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF334155),
                      ),
                    ),
                  ),
                ],
              ),
              if (appointment.departmentName != null && appointment.departmentName!.isNotEmpty) ...[
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(Icons.medical_services_outlined, size: 18, color: Color(0xFF00796B)),
                    const SizedBox(width: 8),
                    Text(
                      appointment.departmentName!,
                      style: const TextStyle(fontSize: 13, color: Color(0xFF64748B)),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 6),
              Row(
                children: [
                  const Icon(Icons.calendar_today_outlined, size: 18, color: Color(0xFF00796B)),
                  const SizedBox(width: 8),
                  Text(
                    '${DateFormatter.formatDate(appointment.effectiveDate)} at ${appointment.effectiveTime}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                      color: Color(0xFF475569),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
