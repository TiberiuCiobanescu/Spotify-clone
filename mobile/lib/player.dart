import 'dart:async';
import 'dart:math';

import 'package:just_audio/just_audio.dart';
import 'package:material_ui/material_ui.dart';

import 'accent.dart';
import 'api.dart';
import 'models/track.dart';

enum PlayerRepeat { off, all, one }

/// Playerul: ce piesă cântă, ce urmează, shuffle și repeat.
class MusicPlayer extends ChangeNotifier {
  MusicPlayer({required this.api, required this.onPlayed}) {
    _stateSubscription = _audio.playerStateStream.listen(_onState);
    _errorSubscription = _audio.errorStream.listen((e) {
      debugPrint('PLAYER eroare: $e');
      _fail();
    });
  }

  final ApiClient api;

  /// Chemată după ce o piesă a fost salvată în istoric.
  final Future<void> Function() onPlayed;

  final AudioPlayer _audio = AudioPlayer();
  final Random _random = Random();

  late final StreamSubscription<Object?> _stateSubscription;
  late final StreamSubscription<Object?> _errorSubscription;

  late final Stream<Duration> positionStream = _audio.positionStream;
  late final Stream<Duration?> durationStream = _audio.durationStream;

  Track? current;
  bool playing = false;
  bool shuffle = false;
  PlayerRepeat repeat = PlayerRepeat.off;
  Color accent = defaultAccent;
  String? error;

  List<Track> _queue = [];
  bool _starting = false;
  bool _buffering = false;
  bool _completed = false;
  bool _disposed = false;
  int _request = 0;

  bool get loading => _starting || _buffering;

  /// Pornește o piesă dintr-o listă. Întoarce un mesaj dacă nu se poate.
  String? play(Track track, List<Track> list) {
    if (!track.hasAudio) return 'Piesa nu are fișier audio.';
    _queue = list.where((t) => t.hasAudio).toList();
    unawaited(_start(track));
    return null;
  }

  void toggle() {
    final track = current;
    if (track == null) return;
    if (error != null) {
      unawaited(_start(track)); // încercăm din nou
    } else if (_audio.playing) {
      unawaited(_audio.pause());
    } else {
      unawaited(_audio.play());
    }
  }

  /// Întoarce false dacă nu mai e nimic de redat.
  bool next() {
    final track = current;
    if (track == null || _queue.isEmpty) return false;

    if (shuffle) {
      final others = _queue.where((t) => t.id != track.id).toList();
      if (others.isNotEmpty) {
        unawaited(_start(others[_random.nextInt(others.length)]));
        return true;
      }
      if (repeat == PlayerRepeat.off) return false;
      unawaited(_start(track));
      return true;
    }

    final index = _queue.indexWhere((t) => t.id == track.id);
    if (index + 1 < _queue.length) {
      unawaited(_start(_queue[index + 1]));
      return true;
    }
    if (repeat == PlayerRepeat.all) {
      unawaited(_start(_queue.first));
      return true;
    }
    return false;
  }

  void previous() {
    final track = current;
    if (track == null || _queue.isEmpty) return;

    final index = _queue.indexWhere((t) => t.id == track.id);
    if (index > 0) {
      unawaited(_start(_queue[index - 1]));
    } else if (repeat == PlayerRepeat.all) {
      unawaited(_start(_queue.last));
    } else {
      unawaited(_audio.seek(Duration.zero));
    }
  }

  Future<void> seek(Duration position) => _audio.seek(position);

  void toggleShuffle() {
    shuffle = !shuffle;
    _notify();
  }

  void cycleRepeat() {
    repeat =
        PlayerRepeat.values[(repeat.index + 1) % PlayerRepeat.values.length];
    _notify();
  }

  Future<void> _start(Track track) async {
    final request = ++_request;
    current = track;
    error = null;
    _starting = true;
    _notify();
    unawaited(_updateAccent(track));

    try {
      await _audio.pause();
      debugPrint('PLAYER: incarc ${track.title}');
      final duration = await _audio.setUrl(api.streamUrl(track));
      debugPrint('PLAYER: incarcat, durata $duration');
      // Între timp s-a putut alege altă piesă.
      if (request != _request || _disposed) return;
      _starting = false;
      _notify();
      unawaited(_audio.play());
      unawaited(_record(track));
    } on PlayerInterruptedException {
      // O piesă mai nouă a luat locul acesteia.
    } catch (e) {
      debugPrint('Redarea a eșuat: $e');
      if (request == _request) _fail();
    }
  }

  void _fail() {
    _starting = false;
    error = 'Nu pot reda piesa. Apasă play ca să încerci din nou.';
    _notify();
  }

  void _onState(PlayerState state) {
    debugPrint('PLAYER: ${state.processingState.name} ${state.playing}');
    final completed = state.processingState == ProcessingState.completed;
    final justEnded = completed && !_completed;
    _completed = completed;
    _buffering =
        state.processingState == ProcessingState.loading ||
        state.processingState == ProcessingState.buffering;
    playing = state.playing && !completed;
    _notify();
    if (justEnded && !_starting) _onTrackEnd();
  }

  void _onTrackEnd() {
    if (repeat == PlayerRepeat.one) {
      unawaited(_audio.seek(Duration.zero));
    } else if (!next()) {
      unawaited(_stopAtStart());
    }
  }

  Future<void> _stopAtStart() async {
    await _audio.pause();
    await _audio.seek(Duration.zero);
  }

  Future<void> _record(Track track) async {
    try {
      await api.recordPlay(track.id);
      if (!_disposed) await onPlayed();
    } catch (e) {
      // Istoricul nu e esențial.
      debugPrint('Istoricul nu a putut fi salvat: $e');
    }
  }

  Future<void> _updateAccent(Track track) async {
    final color = await accentFor(track, api.coverUrl(track));
    if (current?.id != track.id) return;
    accent = color;
    _notify();
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _stateSubscription.cancel();
    _errorSubscription.cancel();
    _audio.dispose();
    super.dispose();
  }
}
