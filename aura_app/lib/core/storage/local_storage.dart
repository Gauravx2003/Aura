import 'package:shared_preferences/shared_preferences.dart';

class LocalStorage {
  static const String _tokenKey = 'auth_token';
  final SharedPreferences _prefs;

  LocalStorage(this._prefs);

  /// Saves the secure backend JWT token to local device storage
  Future<bool> saveToken(String token) async {
    return await _prefs.setString(_tokenKey, token);
  }

  /// Retrieves the active JWT token for request authentication
  String? getToken() {
    return _prefs.getString(_tokenKey);
  }

  /// Clears out the token key to securely handle logout sequences
  Future<bool> clearToken() async {
    return await _prefs.remove(_tokenKey);
  }
}
