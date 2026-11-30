import 'dart:async';

import 'package:flutter/foundation.dart';

import 'api.dart';
import 'models/track.dart';
import 'player.dart';

/// Piesele încărcate, folosite de toate paginile. Așa un like
/// apare imediat peste tot.
class Library extends ChangeNotifier {
  Library(this.api);

  final ApiClient api;

  late final MusicPlayer player = MusicPlayer(
    api: api,
    onPlayed: refreshRecent,
  );

  List<Track> tracks = [];
  List<Track> recent = [];
  bool loading = false;
  bool slow = false; // serverul pornește
  String? error;

  final Set<int> _pendingLikes = {};
  bool _disposed = false;

  List<Track> get likedTracks => tracks.where((t) => t.liked).toList();

  Future<void> load() async {
    if (loading) return;
    loading = true;
    error = null;
    _notify();

    final slowTimer = Timer(const Duration(seconds: 3), () {
      slow = true;
      _notify();
    });

    try {
      tracks = await api.getTracks();
    } on ApiException catch (e) {
      error = e.message;
    } catch (e) {
      debugPrint('Piesele nu au putut fi citite: $e');
      error = 'Nu pot încărca piesele.';
    }

    if (error == null && !_disposed) {
      try {
        recent = await api.getRecent();
      } catch (e) {
        // Istoricul nu e esențial.
        debugPrint('Istoricul nu a putut fi citit: $e');
      }
    }

    slowTimer.cancel();
    loading = false;
    slow = false;
    _notify();
  }

  Future<void> refreshRecent() async {
    try {
      recent = await api.getRecent();
      _notify();
    } catch (e) {
      debugPrint('Istoricul nu a putut fi citit: $e');
    }
  }

  /// Varianta la zi a unei piese (de exemplu, cu like-ul actual).
  Track latest(Track track) {
    return tracks.firstWhere((t) => t.id == track.id, orElse: () => track);
  }

  /// Schimbă like-ul imediat, apoi anunță serverul. Întoarce un mesaj
  /// dacă serverul a refuzat (și anulează schimbarea).
  Future<String?> toggleLike(Track track) async {
    if (!_pendingLikes.add(track.id)) return null;

    final liked = !track.liked;
    _setLiked(track.id, liked);

    try {
      await api.setLiked(track.id, liked);
      return null;
    } on ApiException catch (e) {
      _setLiked(track.id, !liked);
      return e.message;
    } finally {
      _pendingLikes.remove(track.id);
    }
  }

  void _setLiked(int id, bool liked) {
    tracks = [
      for (final t in tracks) t.id == id ? t.copyWith(liked: liked) : t,
    ];
    _notify();
  }

  // După deconectare, răspunsurile întârziate nu mai au unde ajunge.
  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    player.dispose(); // la deconectare muzica se oprește
    super.dispose();
  }
}
