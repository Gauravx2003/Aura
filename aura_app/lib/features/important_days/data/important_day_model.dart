import 'package:json_annotation/json_annotation.dart';

part 'important_day_model.g.dart';

@JsonSerializable()
class ImportantDay {
  final String id;
  final String userId;
  final String title;
  final String labelCategory;
  final String? customLabel;
  final String? notes;
  final DateTime eventDate;
  final bool isRecurring;
  final List<String> reminderOffsets;
  final List<ImportantDayAttachment> attachments;
  final DateTime createdAt;
  final DateTime updatedAt;

  ImportantDay({
    required this.id,
    required this.userId,
    required this.title,
    required this.labelCategory,
    this.customLabel,
    this.notes,
    required this.eventDate,
    this.isRecurring = false,
    this.reminderOffsets = const [],
    this.attachments = const [],
    required this.createdAt,
    required this.updatedAt,
  });

  factory ImportantDay.fromJson(Map<String, dynamic> json) =>
      _$ImportantDayFromJson(json);

  Map<String, dynamic> toJson() => _$ImportantDayToJson(this);
}

@JsonSerializable()
class ImportantDayAttachment {
  final String id;
  final String fileUrl;
  final String? caption;

  ImportantDayAttachment({
    required this.id,
    required this.fileUrl,
    this.caption,
  });

  factory ImportantDayAttachment.fromJson(Map<String, dynamic> json) =>
      _$ImportantDayAttachmentFromJson(json);

  Map<String, dynamic> toJson() => _$ImportantDayAttachmentToJson(this);
}
