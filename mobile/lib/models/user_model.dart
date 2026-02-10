class UserModel {
  final int id;
  final String email;
  final String? fullName;
  final String? gender;
  final DateTime? dateOfBirth;
  final String? phone;
  final String? avatarUrl;
  final String? reminderTime1;
  final String? reminderTime2;
  final bool isActive;
  final DateTime createdAt;

  UserModel({
    required this.id,
    required this.email,
    this.fullName,
    this.gender,
    this.dateOfBirth,
    this.phone,
    this.avatarUrl,
    this.reminderTime1,
    this.reminderTime2,
    this.isActive = true,
    required this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? 0,
      email: json['email'] ?? '',
      fullName: json['full_name'],
      gender: json['gender'],
      dateOfBirth: json['date_of_birth'] != null 
          ? DateTime.parse(json['date_of_birth']) 
          : null,
      phone: json['phone'],
      avatarUrl: json['avatar_url'],
      reminderTime1: json['reminder_time_1'],
      reminderTime2: json['reminder_time_2'],
      isActive: json['is_active'] ?? true,
      createdAt: json['created_at'] != null 
          ? DateTime.parse(json['created_at']) 
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'full_name': fullName,
      'gender': gender,
      'date_of_birth': dateOfBirth?.toIso8601String().split('T')[0],
      'phone': phone,
      'avatar_url': avatarUrl,
      'reminder_time_1': reminderTime1,
      'reminder_time_2': reminderTime2,
      'is_active': isActive,
      'created_at': createdAt.toIso8601String(),
    };
  }

  bool get isProfileComplete => fullName != null && dateOfBirth != null;

  UserModel copyWith({
    int? id,
    String? email,
    String? fullName,
    String? gender,
    DateTime? dateOfBirth,
    String? phone,
    String? avatarUrl,
    String? reminderTime1,
    String? reminderTime2,
    bool? isActive,
    DateTime? createdAt,
  }) {
    return UserModel(
      id: id ?? this.id,
      email: email ?? this.email,
      fullName: fullName ?? this.fullName,
      gender: gender ?? this.gender,
      dateOfBirth: dateOfBirth ?? this.dateOfBirth,
      phone: phone ?? this.phone,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      reminderTime1: reminderTime1 ?? this.reminderTime1,
      reminderTime2: reminderTime2 ?? this.reminderTime2,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}

class LifeStats {
  final int? daysLived;
  final int? monthsLived;
  final int? yearsLived;

  LifeStats({
    this.daysLived,
    this.monthsLived,
    this.yearsLived,
  });

  factory LifeStats.fromJson(Map<String, dynamic> json) {
    return LifeStats(
      daysLived: json['days_lived'],
      monthsLived: json['months_lived'],
      yearsLived: json['years_lived'],
    );
  }
}
