import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import 'models/track.dart';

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

  /// Trezește serverul. Orice răspuns (chiar 401) înseamnă că e pornit.
  Future<bool> wakeUp() async {
    try {
      await _http.get(Uri.parse('$baseUrl/tracks')).timeout(_timeout);
      return true;
    } catch (_) {
      return false;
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

  /// Adresa copertei. Imaginile nu trimit antetul Authorization, așa că
  /// pentru piesele private tokenul se pune în adresă (ca pe web).
  String? coverUrl(Track track) {
    final path = track.coverPath;
    if (path == null) return null;

    var url =
        '$baseUrl/tracks/${track.id}/cover'
        '?v=${Uri.encodeQueryComponent(path)}';
    final token = _token;
    if (!track.isPublic && token != null) {
      url += '&token=${Uri.encodeQueryComponent(token)}';
    }
    return url;
  }

  Future<List<Track>> getTracks() => _getTrackList('/tracks');

  Future<List<Track>> getRecent() => _getTrackList('/history/recent');

  /// Playerul nu trimite antetul Authorization, deci tokenul stă în adresă.
  String streamUrl(Track track) {
    return '$baseUrl/tracks/${track.id}/stream'
        '?token=${Uri.encodeQueryComponent(_token ?? '')}';
  }

  /// Salvează piesa în istoric.
  Future<void> recordPlay(int trackId) async {
    await _authorized(
      (headers) =>
          _http.post(Uri.parse('$baseUrl/history/$trackId'), headers: headers),
    );
  }

  Future<void> setLiked(int trackId, bool liked) async {
    await _authorized(
      (headers) => _http.put(
        Uri.parse('$baseUrl/tracks/$trackId/like?liked=$liked'),
        headers: headers,
      ),
    );
  }

  Future<List<Track>> _getTrackList(String path) async {
    final response = await _authorized(
      (headers) => _http.get(Uri.parse('$baseUrl$path'), headers: headers),
    );

    final data = _decode(response);
    if (data is! List) {
      throw const ApiException('Răspuns neașteptat de la server.');
    }
    return data
        .map((item) => Track.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  /// Cerere cu token. La 401 sesiunea a expirat și ieșim din cont.
  Future<http.Response> _authorized(
    Future<http.Response> Function(Map<String, String> headers) request,
  ) async {
    final token = _token;
    final response = await _send(
      () => request({'Authorization': 'Bearer $token'}),
    );

    if (response.statusCode == 401) {
      // Ignorăm răspunsurile întârziate de la o sesiune veche.
      if (token == _token) await logout();
      throw const ApiException('Sesiunea a expirat. Autentifică-te din nou.');
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException('Eroare de server (${response.statusCode}).');
    }
    return response;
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

    if (response.statusCode != 200) {
      throw ApiException(_serverError(response));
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

  /// Backendul trimite {"error": "mesaj în română"}.
  String _serverError(http.Response response) {
    try {
      final data = _decode(response);
      if (data is Map && data['error'] is String && response.statusCode < 500) {
        return data['error'] as String;
      }
    } on ApiException {
      // Răspunsul nu e JSON: folosim mesajul general.
    }
    return 'Ceva nu a mers (cod ${response.statusCode}). Încearcă din nou.';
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
