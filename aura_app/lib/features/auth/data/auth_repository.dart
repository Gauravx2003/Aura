import 'package:dio/dio.dart';
import '../../../../core/api/api_client.dart';
import '../../../../core/api/endpoints.dart';

class AuthRepository {
  final ApiClient _apiClient;

  AuthRepository(this._apiClient);

  /// Submits new profile credentials to the registration backend
  Future<Map<String, dynamic>> register({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _apiClient.post(
        Endpoints.register,
        data: {'email': email, 'password': password},
      );
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      final errorMessage = e.response?.data?['error'] ?? 'Registration failed';
      throw Exception(errorMessage);
    }
  }

  /// Validates existing credentials and fetches a user session token
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _apiClient.post(
        Endpoints.login,
        data: {'email': email, 'password': password},
      );
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      final errorMessage = e.response?.data?['error'] ?? 'Login failed';
      throw Exception(errorMessage);
    }
  }
}
