import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:intl/intl.dart';
import '../../../core/api/api_client.dart';
import '../../../core/api/endpoints.dart';
import '../../../main.dart'; // To get apiClientProvider
import 'entry.dart';

class EntryRepository {
  final ApiClient _apiClient;

  EntryRepository(this._apiClient);

  Future<MonthlyEntriesResponse> getEntries(int year, int month) async {
    final response = await _apiClient.get(
      Endpoints.entries, // I will need to add this endpoint or just use '/entries'
      queryParameters: {
        'year': year,
        'month': month,
      },
    );
    
    return MonthlyEntriesResponse.fromJson(response.data);
  }

  Future<void> createEntry({
    required DateTime logDate,
    required int moodScore,
    String? notes,
    List<String> habitIds = const [],
    String? attachmentPath,
  }) async {
    final formData = FormData.fromMap({
      'logDate': DateFormat('yyyy-MM-dd').format(logDate),
      'moodScore': moodScore.toString(),
      if (notes != null && notes.isNotEmpty) 'notes': notes,
      if (habitIds.isNotEmpty) 'habitIds': habitIds.join(','),
      if (attachmentPath != null)
        'attachment': await MultipartFile.fromFile(attachmentPath),
    });

    await _apiClient.post(Endpoints.entries, data: formData);
  }
}

final entryRepositoryProvider = Provider<EntryRepository>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return EntryRepository(apiClient);
});

// A provider to fetch entries for a specific year and month
final monthlyEntriesProvider = FutureProvider.family<MonthlyEntriesResponse, DateTime>((ref, date) {
  final repository = ref.watch(entryRepositoryProvider);
  return repository.getEntries(date.year, date.month);
});
