// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'important_day_model.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ImportantDay _$ImportantDayFromJson(Map<String, dynamic> json) => ImportantDay(
  id: json['id'] as String,
  userId: json['userId'] as String,
  title: json['title'] as String,
  labelCategory: json['labelCategory'] as String,
  customLabel: json['customLabel'] as String?,
  notes: json['notes'] as String?,
  eventDate: DateTime.parse(json['eventDate'] as String),
  isRecurring: json['isRecurring'] as bool? ?? false,
  reminderOffsets:
      (json['reminderOffsets'] as List<dynamic>?)
          ?.map((e) => e as String)
          .toList() ??
      const [],
  attachments:
      (json['attachments'] as List<dynamic>?)
          ?.map(
            (e) => ImportantDayAttachment.fromJson(e as Map<String, dynamic>),
          )
          .toList() ??
      const [],
  createdAt: DateTime.parse(json['createdAt'] as String),
  updatedAt: DateTime.parse(json['updatedAt'] as String),
);

Map<String, dynamic> _$ImportantDayToJson(ImportantDay instance) =>
    <String, dynamic>{
      'id': instance.id,
      'userId': instance.userId,
      'title': instance.title,
      'labelCategory': instance.labelCategory,
      'customLabel': instance.customLabel,
      'notes': instance.notes,
      'eventDate': instance.eventDate.toIso8601String(),
      'isRecurring': instance.isRecurring,
      'reminderOffsets': instance.reminderOffsets,
      'attachments': instance.attachments,
      'createdAt': instance.createdAt.toIso8601String(),
      'updatedAt': instance.updatedAt.toIso8601String(),
    };

ImportantDayAttachment _$ImportantDayAttachmentFromJson(
  Map<String, dynamic> json,
) => ImportantDayAttachment(
  id: json['id'] as String,
  fileUrl: json['fileUrl'] as String,
  caption: json['caption'] as String?,
);

Map<String, dynamic> _$ImportantDayAttachmentToJson(
  ImportantDayAttachment instance,
) => <String, dynamic>{
  'id': instance.id,
  'fileUrl': instance.fileUrl,
  'caption': instance.caption,
};
