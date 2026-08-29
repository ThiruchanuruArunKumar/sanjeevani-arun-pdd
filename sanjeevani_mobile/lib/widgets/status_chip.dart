import 'package:flutter/material.dart';

class StatusChip extends StatelessWidget {
  final String status;

  const StatusChip({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    String label;

    switch (status.toUpperCase()) {
      case 'SUBMITTED_TO_ADMIN':
      case 'PENDING':
      case 'PENDING_ADMIN_APPROVAL':
        bg = const Color(0xFFFEF3C7);
        fg = const Color(0xFFD97706);
        label = status == 'SUBMITTED_TO_ADMIN' ? 'Submitted' : (status == 'PENDING_ADMIN_APPROVAL' ? 'Pending Approval' : 'Pending');
        break;
      case 'DOCTOR_ASSIGNED':
        bg = const Color(0xFFE0F2FE);
        fg = const Color(0xFF0284C7);
        label = 'Doctor Assigned';
        break;
      case 'APPOINTMENT_SCHEDULED':
      case 'SCHEDULED':
        bg = const Color(0xFFDBEAFE);
        fg = const Color(0xFF2563EB);
        label = 'Scheduled';
        break;
      case 'PRESCRIPTION_PENDING':
        bg = const Color(0xFFF3E8FF);
        fg = const Color(0xFF7E22CE);
        label = 'Prescription Review';
        break;
      case 'COMPLETED':
      case 'APPROVED':
        bg = const Color(0xFFDCFCE7);
        fg = const Color(0xFF16A34A);
        label = status == 'APPROVED' ? 'Approved' : 'Completed';
        break;
      case 'CANCELLED':
      case 'REJECTED':
      case 'DOCTOR_REJECTED':
        bg = const Color(0xFFFEE2E2);
        fg = const Color(0xFFDC2626);
        label = status == 'DOCTOR_REJECTED' ? 'Doctor Declined' : (status == 'REJECTED' ? 'Rejected' : 'Cancelled');
        break;
      case 'CRITICAL':
        bg = const Color(0xFFFFE4E6);
        fg = const Color(0xFFE11D48);
        label = 'CRITICAL SOS';
        break;
      default:
        bg = Colors.grey.shade200;
        fg = Colors.grey.shade800;
        label = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: fg.withOpacity(0.3)),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: fg,
          fontSize: 12,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }
}
