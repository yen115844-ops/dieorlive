class CheckInModel {
  final int id;
  final DateTime checkInDate;
  final DateTime checkInTime;
  final String? note;

  CheckInModel({
    required this.id,
    required this.checkInDate,
    required this.checkInTime,
    this.note,
  });

  factory CheckInModel.fromJson(Map<String, dynamic> json) {
    return CheckInModel(
      id: json['id'],
      checkInDate: DateTime.parse(json['check_in_date']),
      checkInTime: DateTime.parse(json['check_in_time']),
      note: json['note'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'check_in_date': checkInDate.toIso8601String().split('T')[0],
      'check_in_time': checkInTime.toIso8601String(),
      'note': note,
    };
  }
}

class CheckInStats {
  final int streak;
  final int totalCheckIns;
  final DateTime? lastCheckIn;
  final int? daysSinceLastCheckIn;

  CheckInStats({
    required this.streak,
    required this.totalCheckIns,
    this.lastCheckIn,
    this.daysSinceLastCheckIn,
  });

  factory CheckInStats.fromJson(Map<String, dynamic> json) {
    return CheckInStats(
      streak: json['streak'] ?? 0,
      totalCheckIns: json['total_check_ins'] ?? 0,
      lastCheckIn: json['last_check_in'] != null 
          ? DateTime.parse(json['last_check_in']) 
          : null,
      daysSinceLastCheckIn: json['days_since_last_check_in'],
    );
  }
}
