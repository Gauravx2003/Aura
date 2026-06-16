import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:intl/intl.dart';
import '../../../core/api/api_client.dart';
import '../../../core/api/endpoints.dart';
import '../../../main.dart'; // To get apiClientProvider
import 'important_day_model.dart';

class ImportantDaysRepository {
  final ApiClient _apiClient;

  ImportantDaysRepository(this._apiClient);

  Future<List<ImportantDay>> getImportantDays({bool upcoming = true}) async {
    final response = await _apiClient.get(
      Endpoints.importantDays,
      queryParameters: {'upcoming': upcoming},
    );
    
    final List<dynamic> data = response.data['data'] ?? [];
    return data.map((json) => ImportantDay.fromJson(json)).toList();
  }

  Future<ImportantDay> createImportantDay({
    required String title,
    required String labelCategory,
    String? customLabel,
    String? notes,
    required DateTime eventDate,
    bool isRecurring = false,
    List<String> reminderOffsets = const [],
    String? attachmentPath,
  }) async {
    final response = await _apiClient.post(
      Endpoints.importantDays,
      data: {
        'title': title,
        'labelCategory': labelCategory,
        if (customLabel != null && customLabel.isNotEmpty) 'customLabel': customLabel,
        if (notes != null && notes.isNotEmpty) 'notes': notes,
        'eventDate': DateFormat('yyyy-MM-dd').format(eventDate),
        'isRecurring': isRecurring,
        'reminderOffsets': reminderOffsets,
      },
    );
    
    ImportantDay createdDay = ImportantDay.fromJson(response.data['data']);

    if (attachmentPath != null) {
      createdDay = await _uploadAttachment(createdDay.id, attachmentPath);
    }

    return createdDay;
  }

  Future<ImportantDay> _uploadAttachment(String dayId, String attachmentPath) async {
    final formData = FormData.fromMap({
      'attachments': await MultipartFile.fromFile(attachmentPath),
    });

    final response = await _apiClient.post(
      '${Endpoints.importantDays}/$dayId/attachments',
      data: formData,
    );
    
    // The upload response returns an array of attachments.
    // To return the updated ImportantDay, we might need to fetch it again or manually update the local object.
    // For simplicity, fetch the updated day.
    return await getImportantDayById(dayId);
  }

  Future<ImportantDay> getImportantDayById(String id) async {
    final response = await _apiClient.get('${Endpoints.importantDays}/$id');
    return ImportantDay.fromJson(response.data['data']);
  }
}

final importantDaysRepositoryProvider = Provider<ImportantDaysRepository>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return ImportantDaysRepository(apiClient);
});

final importantDaysProvider = FutureProvider<List<ImportantDay>>((ref) {
  final repository = ref.watch(importantDaysRepositoryProvider);
  return repository.getImportantDays(upcoming: true);
});
