import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_client.dart';
import '../../../core/api/endpoints.dart';
import '../../../main.dart'; // To get apiClientProvider

class HabitModel {
  final String id;
  final String name;
  final String icon;

  HabitModel({
    required this.id,
    required this.name,
    required this.icon,
  });

  factory HabitModel.fromJson(Map<String, dynamic> json) {
    return HabitModel(
      id: json['id'] as String,
      name: json['name'] as String,
      icon: json['icon'] as String,
    );
  }
}

class HabitRepository {
  final ApiClient _apiClient;

  HabitRepository(this._apiClient);

  Future<List<HabitModel>> getHabits() async {
    final response = await _apiClient.get(Endpoints.habits);
    final data = response.data as List;
    return data.map((json) => HabitModel.fromJson(json as Map<String, dynamic>)).toList();
  }
}

final habitRepositoryProvider = Provider<HabitRepository>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return HabitRepository(apiClient);
});

final habitsProvider = FutureProvider<List<HabitModel>>((ref) async {
  final repository = ref.watch(habitRepositoryProvider);
  return repository.getHabits();
});
