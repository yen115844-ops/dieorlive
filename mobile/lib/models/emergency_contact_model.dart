class EmergencyContact {
  final int? id;
  final String name;
  final String? relationship;
  final String email;
  final String? phone;
  final bool isPrimary;
  final DateTime? createdAt;

  EmergencyContact({
    this.id,
    required this.name,
    this.relationship,
    required this.email,
    this.phone,
    this.isPrimary = false,
    this.createdAt,
  });

  factory EmergencyContact.fromJson(Map<String, dynamic> json) {
    return EmergencyContact(
      id: json['id'],
      name: json['name'],
      relationship: json['relationship'],
      email: json['email'],
      phone: json['phone'],
      isPrimary: json['is_primary'] ?? false,
      createdAt: json['created_at'] != null 
          ? DateTime.parse(json['created_at']) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'name': name,
      'relationship': relationship,
      'email': email,
      'phone': phone,
      'is_primary': isPrimary,
    };
  }

  EmergencyContact copyWith({
    int? id,
    String? name,
    String? relationship,
    String? email,
    String? phone,
    bool? isPrimary,
    DateTime? createdAt,
  }) {
    return EmergencyContact(
      id: id ?? this.id,
      name: name ?? this.name,
      relationship: relationship ?? this.relationship,
      email: email ?? this.email,
      phone: phone ?? this.phone,
      isPrimary: isPrimary ?? this.isPrimary,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}
