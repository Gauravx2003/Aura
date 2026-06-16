class Endpoints {
  // Use localhost for Web/Desktop.
  // (Note: If you test on an Android Emulator later, change this to 'http://10.0.2.2:3000')
  static const String baseUrl = 'http://localhost:3000/api';

  static const String login = '/auth/login';
  static const String register = '/auth/register';
  static const String goals = '/goals';
  static const String entries = '/entries';
  static const String habits = '/habits';
  static const String importantDays = '/impdate';
}
