class DailyEntry {
  final String id;
  final String userId;
  final String logDate;
  final int moodScore;
  final String? notes;
  final DateTime createdAt;
  final DateTime updatedAt;
  final List<HabitData> habits;
  final List<AttachmentData> attachments;

  DailyEntry({
    required this.id,
    required this.userId,
    required this.logDate,
    required this.moodScore,
    this.notes,
    required this.createdAt,
    required this.updatedAt,
    this.habits = const [],
    this.attachments = const [],
  });

  factory DailyEntry.fromJson(Map<String, dynamic> json) {
    return DailyEntry(
      id: json['id'] as String,
      userId: json['userId'] as String,
      logDate: json['logDate'] as String,
      moodScore: json['moodScore'] as int,
      notes: json['notes'] as String?,
      createdAt: DateTime.parse(json['createdAt'] as String),
      updatedAt: DateTime.parse(json['updatedAt'] as String),
      habits: (json['habits'] as List<dynamic>?)
              ?.map((e) => HabitData.fromJson(e as Map<String, dynamic>))
              .toList() ??
          const [],
      attachments: (json['attachments'] as List<dynamic>?)
              ?.map((e) => AttachmentData.fromJson(e as Map<String, dynamic>))
              .toList() ??
          const [],
    );
  }
}

class HabitData {
  final String habitName;
  final String habitIcon;

  HabitData({
    required this.habitName,
    required this.habitIcon,
  });

  factory HabitData.fromJson(Map<String, dynamic> json) {
    return HabitData(
      habitName: json['habitName'] as String,
      habitIcon: json['habitIcon'] as String,
    );
  }
}

class AttachmentData {
  final String filePath;

  AttachmentData({
    required this.filePath,
  });

  factory AttachmentData.fromJson(Map<String, dynamic> json) {
    return AttachmentData(
      filePath: json['filePath'] as String,
    );
  }
}

class StreakData {
  final String id;
  final String userId;
  final int currentStreak;
  final int longestStreak;
  final String? lastLoggedDate;
  final DateTime updatedAt;

  StreakData({
    required this.id,
    required this.userId,
    required this.currentStreak,
    required this.longestStreak,
    this.lastLoggedDate,
    required this.updatedAt,
  });

  factory StreakData.fromJson(Map<String, dynamic> json) {
    return StreakData(
      id: json['id'] as String,
      userId: json['userId'] as String,
      currentStreak: json['currentStreak'] as int,
      longestStreak: json['longest_streak'] ?? json['longestStreak'] ?? 0,
      lastLoggedDate: json['lastLoggedDate'] as String?,
      updatedAt: DateTime.parse(json['updatedAt'] as String),
    );
  }
}

class MonthlyEntriesResponse {
  final List<DailyEntry> logs;
  final StreakData? streak;

  MonthlyEntriesResponse({
    required this.logs,
    this.streak,
  });

  factory MonthlyEntriesResponse.fromJson(Map<String, dynamic> json) {
    return MonthlyEntriesResponse(
      logs: (json['logs'] as List<dynamic>?)
              ?.map((e) => DailyEntry.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      streak: json['streak'] != null
          ? StreakData.fromJson(json['streak'] as Map<String, dynamic>)
          : null,
    );
  }
}
