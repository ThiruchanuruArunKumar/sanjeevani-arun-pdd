import 'package:flutter/material.dart';
import '../models/prescription.dart';
import '../utils/date_formatter.dart';
import 'status_chip.dart';

class PrescriptionCard extends StatelessWidget {
  final PrescriptionModel prescription;
  final VoidCallback onTap;

  const PrescriptionCard({
    super.key,
    required this.prescription,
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
                      prescription.diagnosis ?? 'Prescription Record',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF1E293B),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  StatusChip(status: prescription.status),
                ],
              ),
              const Divider(height: 20),
              if (prescription.doctorName != null) ...[
                Row(
                  children: [
                    const Icon(Icons.local_hospital_outlined, size: 18, color: Color(0xFF00796B)),
                    const SizedBox(width: 8),
                    Text(
                      'Dr. ${prescription.doctorName}',
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155)),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
              ],
              Row(
                children: [
                  const Icon(Icons.access_time_outlined, size: 18, color: Color(0xFF00796B)),
                  const SizedBox(width: 8),
                  Text(
                    'Prescribed: ${DateFormatter.formatDateTime(prescription.createdAt)}',
                    style: const TextStyle(fontSize: 13, color: Color(0xFF64748B)),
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
