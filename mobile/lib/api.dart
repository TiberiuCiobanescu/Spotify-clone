import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

/// Eroare cu un mesaj care poate fi afișat direct utilizatorului.
class ApiException implements Exception {
  const ApiException(this.message);

  final String message;

  @override
  String toString() => message;
}

/// Tot ce ține de comunicarea cu backendul.
class ApiClient extends ChangeNotifier {
  static const baseUrl = 'https://musicapp-i6mi.onrender.com/api';

  // Render (plan gratuit) poate avea nevoie de circa un minut să pornească.
  static const _timeout = Duration(seconds: 90);

  final http.Client _http = http.Client();

  // Tokenul este păstrat criptat pe telefon.
  final FlutterSecureStorage _storage = FlutterSecureStorage();

  String? _token;
  String? _username;

  bool get isLoggedIn => _token != null;
  String get username => _username ?? '';

  Future<void> loadSession() async {
    try {
      _token = await _storage.read(key: 'token');
      _username = await _storage.read(key: 'username');
    } catch (error) {
      // Dacă datele salvate nu pot fi citite, pornim delogați.
      debugPrint('Sesiunea nu a putut fi citită: $error');
      _token = null;
      _username = null;
    }
  }

  /// Trimite o cerere "în gol" ca serverul să înceapă să pornească.
  Future<void> wakeUp() async {
    try {
      await _http.get(Uri.parse('$baseUrl/tracks')).timeout(_timeout);
    } catch (_) {
      // Nu contează răspunsul.
    }
  }

  Future<void> login(String username, String password) {
    return _authenticate('login', username, password);
  }

  Future<void> register(String username, String password) {
    return _authenticate('register', username, password);
  }

  Future<void> logout() async {
    _token = null;
    _username = null;
    try {
      await _storage.delete(key: 'token');
      await _storage.delete(key: 'username');
    } catch (error) {
      debugPrint('Sesiunea nu a putut fi ștearsă: $error');
    }
    notifyListeners();
  }

  Future<List<Map<String, dynamic>>> getTracks() async {
    final response = await _send(
      () => _http.get(
        Uri.parse('$baseUrl/tracks'),
        headers: {'Authorization': 'Bearer $_token'},
      ),
    );

    if (response.statusCode == 401 || response.statusCode == 403) {
      await logout();
      throw const ApiException('Sesiunea a expirat. Autentifică-te din nou.');
    }
    if (response.statusCode != 200) {
      throw ApiException('Eroare de server (${response.statusCode}).');
    }

    final data = _decode(response);
    if (data is! List) {
      throw const ApiException('Răspuns neașteptat de la server.');
    }
    return data.cast<Map<String, dynamic>>();
  }

  Future<void> _authenticate(
    String action,
    String username,
    String password,
  ) async {
    final response = await _send(
      () => _http.post(
        Uri.parse('$baseUrl/auth/$action'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'username': username, 'password': password}),
      ),
    );

    final status = response.statusCode;
    if (status != 200 && status != 201) {
      throw ApiException(_authError(action, status));
    }

    final data = _decode(response);
    if (data is! Map || data['token'] is! String) {
      throw const ApiException('Serverul nu a trimis tokenul.');
    }

    final token = data['token'] as String;
    final name = data['username'] as String? ?? username;

    await _storage.write(key: 'token', value: token);
    await _storage.write(key: 'username', value: name);

    _token = token;
    _username = name;
    notifyListeners();
  }

  String _authError(String action, int status) {
    if (status >= 500) {
      return 'Serverul are o problemă ($status). Încearcă din nou.';
    }
    if (action == 'login' && [400, 401, 403].contains(status)) {
      return 'Nume de utilizator sau parolă greșite.';
    }
    if (action == 'register' && [400, 409].contains(status)) {
      return 'Contul nu a putut fi creat. Numele poate fi deja folosit '
          'sau datele nu sunt acceptate.';
    }
    return 'Cererea a eșuat (cod $status).';
  }

  Future<http.Response> _send(Future<http.Response> Function() request) async {
    try {
      return await request().timeout(_timeout);
    } on TimeoutException {
      throw const ApiException(
        'Serverul răspunde prea greu. Încearcă din nou.',
      );
    } catch (error) {
      debugPrint('Eroare de rețea: $error');
      throw const ApiException(
        'Nu mă pot conecta la server. Verifică internetul.',
      );
    }
  }

  dynamic _decode(http.Response response) {
    try {
      // utf8.decode păstrează corect diacriticele.
      return jsonDecode(utf8.decode(response.bodyBytes));
    } on FormatException {
      throw const ApiException('Răspuns invalid de la server.');
    }
  }
}
