import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
// Fix: Change this line to use your exact package name layout
import 'core/storage/local_storage.dart';
import 'core/api/api_client.dart';
import 'core/api/endpoints.dart';
import 'features/auth/data/auth_repository.dart';
import 'features/auth/presentation/login_screen.dart';

final localStorageProvider = Provider<LocalStorage>((ref) {
  throw UnimplementedError('Initialize SharedPreferences inside main() first');
});

// New: Register our automated network client provider link
final apiClientProvider = Provider<ApiClient>((ref) {
  final storage = ref.watch(localStorageProvider);
  return ApiClient(storage, baseUrl: Endpoints.baseUrl);
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  final apiClient = ref.watch(apiClientProvider);
  return AuthRepository(apiClient);
});

void main() async {
  // Ensure native UI frameworks are fully initialized before loading assets
  WidgetsFlutterBinding.ensureInitialized();

  // Prefetch local storage handles asynchronously
  final sharedPrefs = await SharedPreferences.getInstance();
  final storageInstance = LocalStorage(sharedPrefs);

  runApp(
    ProviderScope(
      overrides: [
        // Inject the live asynchronous SharedPreferences instance into our global provider
        localStorageProvider.overrideWithValue(storageInstance),
      ],
      child: const AuraApp(),
    ),
  );
}

class AuraApp extends StatelessWidget {
  const AuraApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Aura',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF6C63FF),
          brightness: Brightness.light,
        ),
      ),
      // 2. Update home targeting to display your functional authentication forms!
      home: const LoginScreen(),
    );
  }
}
