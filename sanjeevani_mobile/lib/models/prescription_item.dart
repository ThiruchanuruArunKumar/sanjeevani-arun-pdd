class PrescriptionItemModel {
  final int? id;
  final int? prescriptionId;
  final String medicineName;
  final String dosage;
  final String frequency;
  final String duration;
  final bool beforeFood;
  final String? instructions;

  PrescriptionItemModel({
    this.id,
    this.prescriptionId,
    required this.medicineName,
    required this.dosage,
    required this.frequency,
    required this.duration,
    this.beforeFood = false,
    this.instructions,
  });

  factory PrescriptionItemModel.fromJson(Map<String, dynamic> json) {
    return PrescriptionItemModel(
      id: json['id'] != null ? (json['id'] is int ? json['id'] : int.parse(json['id'].toString())) : null,
      prescriptionId: json['prescription_id'] != null
          ? (json['prescription_id'] is int ? json['prescription_id'] : int.parse(json['prescription_id'].toString()))
          : null,
      medicineName: json['medicine_name'] ?? '',
      dosage: json['dosage'] ?? '',
      frequency: json['frequency'] ?? '',
      duration: json['duration'] ?? '',
      beforeFood: json['before_food'] ?? false,
      instructions: json['instructions'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      if (prescriptionId != null) 'prescription_id': prescriptionId,
      'medicineName': medicineName,
      'dosage': dosage,
      'frequency': frequency,
      'duration': duration,
      'beforeFood': beforeFood,
      'instructions': instructions ?? '',
    };
  }
}
