import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';
import '../../../main.dart'; // To access global storage and repo providers
import '../data/auth_repository.dart';

/// Predictable states for the authentication context cycle
abstract class AuthState {
  const AuthState();
}

class AuthInitial extends AuthState {
  const AuthInitial();
}

class AuthLoading extends AuthState {
  const AuthLoading();
}

class AuthSuccess extends AuthState {
  final String token;
  const AuthSuccess(this.token);
}

class AuthFailure extends AuthState {
  final String errorMessage;
  const AuthFailure(this.errorMessage);
}

/// Core Notifier processing incoming authentication form streams
class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository _authRepository;
  final Ref _ref;

  AuthNotifier(this._authRepository, this._ref) : super(const AuthInitial());

  /// Coordinates form registration execution loops
  Future<void> submitRegister({
    required String email,
    required String password,
  }) async {
    state = const AuthLoading();
    try {
      final responseData = await _authRepository.register(
        email: email,
        password: password,
      );
      final token = responseData['token'] as String;

      // Persist token down onto hardware disk memory dynamically
      await _ref.read(localStorageProvider).saveToken(token);

      state = AuthSuccess(token);
    } catch (e) {
      state = AuthFailure(e.toString().replaceAll('Exception: ', ''));
    }
  }

  /// Coordinates form login validation execution loops
  Future<void> submitLogin({
    required String email,
    required String password,
  }) async {
    state = const AuthLoading();
    try {
      final responseData = await _authRepository.login(
        email: email,
        password: password,
      );
      final token = responseData['token'] as String;

      // Persist token down onto hardware disk memory dynamically
      await _ref.read(localStorageProvider).saveToken(token);

      state = AuthSuccess(token);
    } catch (e) {
      state = AuthFailure(e.toString().replaceAll('Exception: ', ''));
    }
  }

  /// Clears token cache maps and securely logs out user contexts
  Future<void> logout() async {
    await _ref.read(localStorageProvider).clearToken();
    state = const AuthInitial();
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final repository = ref.watch(authRepositoryProvider);
  return AuthNotifier(repository, ref);
});
