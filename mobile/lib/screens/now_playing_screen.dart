import 'dart:math' as math;
import 'dart:ui' show FontFeature, ImageFilter;

import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../models/track.dart';
import '../player.dart';
import '../theme.dart';
import '../widgets/app_icons.dart';
import '../widgets/cover.dart';
import '../widgets/player_icons.dart';

/// Deschide ecranul mare, care urcă de jos.
void openNowPlaying(BuildContext context, Library library) {
  Navigator.of(context).push(
    PageRouteBuilder<void>(
      pageBuilder: (_, _, _) => NowPlayingScreen(library: library),
      transitionsBuilder: (_, animation, _, child) => SlideTransition(
        position: Tween(begin: const Offset(0, 1), end: Offset.zero).animate(
          CurvedAnimation(parent: animation, curve: Curves.easeOutCubic),
        ),
        child: child,
      ),
    ),
  );
}

class NowPlayingScreen extends StatefulWidget {
  const NowPlayingScreen({super.key, required this.library});

  final Library library;

  @override
  State<NowPlayingScreen> createState() => _NowPlayingScreenState();
}

class _NowPlayingScreenState extends State<NowPlayingScreen> {
  @override
  void initState() {
    super.initState();
    widget.library.api.addListener(_onSessionChange);
  }

  @override
  void dispose() {
    widget.library.api.removeListener(_onSessionChange);
    super.dispose();
  }

  // Dacă sesiunea expiră, ne întoarcem la ecranul de login.
  void _onSessionChange() {
    if (!widget.library.api.isLoggedIn && mounted) {
      Navigator.of(context).popUntil((route) => route.isFirst);
    }
  }

  @override
  Widget build(BuildContext context) {
    final library = widget.library;
    final player = library.player;

    return Scaffold(
      backgroundColor: const Color(0xFF0A0A0F),
      body: ListenableBuilder(
        listenable: Listenable.merge([library, player]),
        builder: (context, _) {
          final current = player.current;
          if (current == null) return const SizedBox.shrink();
          final track = library.latest(current);

          return Stack(
            fit: StackFit.expand,
            children: [
              _Background(
                url: library.api.coverUrl(track),
                accent: player.accent,
              ),
              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                  child: Column(
                    children: [
                      _header(context),
                      Expanded(child: Center(child: _artwork(track))),
                      _info(context, track),
                      const SizedBox(height: 10),
                      _SeekBar(
                        key: ValueKey(track.id),
                        player: player,
                        track: track,
                      ),
                      const SizedBox(height: 10),
                      _Controls(player: player),
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _header(BuildContext context) {
    return SizedBox(
      height: 44,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Text(
            'ACUM CÂNTĂ',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              letterSpacing: 2.6,
              color: Colors.white.withValues(alpha: 0.8),
            ),
          ),
          Align(
            alignment: Alignment.centerRight,
            child: IconButton(
              tooltip: 'Închide',
              style: IconButton.styleFrom(
                backgroundColor: Colors.black.withValues(alpha: 0.35),
              ),
              onPressed: () => Navigator.of(context).pop(),
              icon: const PlayerIconView(PlayerIcon.close, size: 22),
            ),
          ),
        ],
      ),
    );
  }

  Widget _artwork(Track track) {
    final player = widget.library.player;

    return LayoutBuilder(
      builder: (context, box) {
        final screen = MediaQuery.sizeOf(context);
        final size = math.max(
          0.0,
          [
            screen.width * 0.8,
            screen.height * 0.42,
            box.maxHeight - 24,
          ].reduce(math.min),
        );

        // La pauză coperta se micșorează puțin, ca pe web.
        return AnimatedScale(
          scale: player.playing ? 1 : 0.95,
          duration: const Duration(milliseconds: 600),
          curve: Curves.easeOut,
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              boxShadow: [
                BoxShadow(
                  color: player.accent.withValues(alpha: 0.45),
                  blurRadius: 60,
                  spreadRadius: -16,
                  offset: const Offset(0, 28),
                ),
              ],
            ),
            child: Cover(
              api: widget.library.api,
              track: track,
              size: size,
              radius: 14,
            ),
          ),
        );
      },
    );
  }

  Widget _info(BuildContext context, Track track) {
    final library = widget.library;
    final error = library.player.error;

    return Padding(
      padding: const EdgeInsets.only(left: 14),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  track.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 21,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.4,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  error ?? track.artistLabel,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 15,
                    color: error == null
                        ? Colors.white.withValues(alpha: 0.8)
                        : AppColors.error,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            tooltip: track.liked
                ? 'Elimină din Piese apreciate'
                : 'Adaugă la Piese apreciate',
            onPressed: () async {
              final messenger = ScaffoldMessenger.of(context);
              final message = await library.toggleLike(track);
              if (message != null) {
                messenger.showSnackBar(SnackBar(content: Text(message)));
              }
            },
            icon: AppIconView(
              AppIcon.heart,
              size: 26,
              filled: track.liked,
              color: track.liked
                  ? AppColors.green
                  : Colors.white.withValues(alpha: 0.85),
            ),
          ),
        ],
      ),
    );
  }
}

/// Coperta estompată, în spatele întregului ecran.
class _Background extends StatelessWidget {
  const _Background({required this.url, required this.accent});

  final String? url;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final cover = url;

    return Stack(
      fit: StackFit.expand,
      children: [
        if (cover != null)
          ClipRect(
            child: ImageFiltered(
              imageFilter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
              child: Transform.scale(
                scale: 1.2,
                child: Image.network(
                  cover,
                  fit: BoxFit.cover,
                  cacheWidth: 400,
                  color: Colors.black.withValues(alpha: 0.2),
                  colorBlendMode: BlendMode.darken,
                  errorBuilder: (_, _, _) => const SizedBox.shrink(),
                ),
              ),
            ),
          ),
        DecoratedBox(
          decoration: BoxDecoration(
            gradient: RadialGradient(
              center: const Alignment(0, -0.4),
              radius: 1,
              colors: [
                accent.withValues(alpha: cover == null ? 0.35 : 0.12),
                accent.withValues(alpha: 0),
              ],
            ),
          ),
        ),
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [Color(0x330A0A0F), Color(0x590A0A0F), Color(0xE60A0A0F)],
            ),
          ),
        ),
      ],
    );
  }
}

/// Bara de progres, care se poate trage.
class _SeekBar extends StatefulWidget {
  const _SeekBar({super.key, required this.player, required this.track});

  final MusicPlayer player;
  final Track track;

  @override
  State<_SeekBar> createState() => _SeekBarState();
}

class _SeekBarState extends State<_SeekBar> {
  double? _drag; // poziția cât timp tragi de bară

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<Duration?>(
      stream: widget.player.durationStream,
      builder: (context, durationSnapshot) {
        final duration =
            durationSnapshot.data ??
            Duration(seconds: widget.track.durationSeconds ?? 0);

        return StreamBuilder<Duration>(
          stream: widget.player.positionStream,
          builder: (context, positionSnapshot) {
            final total = duration.inMilliseconds.toDouble();
            final position =
                (positionSnapshot.data ?? Duration.zero).inMilliseconds;
            final shown = (_drag ?? position.toDouble()).clamp(0.0, total);
            final elapsed = Duration(milliseconds: shown.round());

            return Column(
              children: [
                SliderTheme(
                  data: SliderTheme.of(context).copyWith(
                    trackHeight: 4,
                    activeTrackColor: Colors.white,
                    inactiveTrackColor: Colors.white.withValues(alpha: 0.25),
                    thumbColor: Colors.white,
                    thumbShape: const RoundSliderThumbShape(
                      enabledThumbRadius: 7,
                    ),
                    overlayShape: const RoundSliderOverlayShape(
                      overlayRadius: 14,
                    ),
                  ),
                  child: Slider(
                    max: total > 0 ? total : 1,
                    value: shown,
                    onChanged: total > 0
                        ? (value) => setState(() => _drag = value)
                        : null,
                    onChangeEnd: (value) async {
                      await widget.player.seek(
                        Duration(milliseconds: value.round()),
                      );
                      if (mounted) setState(() => _drag = null);
                    },
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _time(_format(elapsed)),
                      _time('-${_format(duration - elapsed)}'),
                    ],
                  ),
                ),
              ],
            );
          },
        );
      },
    );
  }

  Widget _time(String text) {
    return Text(
      text,
      style: TextStyle(
        fontSize: 12,
        color: Colors.white.withValues(alpha: 0.7),
        fontFeatures: const [FontFeature.tabularFigures()],
      ),
    );
  }

  String _format(Duration time) {
    final seconds = math.max(0, time.inSeconds);
    return '${seconds ~/ 60}:${(seconds % 60).toString().padLeft(2, '0')}';
  }
}

/// Shuffle, anterioara, play, următoarea, repeat.
class _Controls extends StatelessWidget {
  const _Controls({required this.player});

  final MusicPlayer player;

  @override
  Widget build(BuildContext context) {
    final idle = Colors.white.withValues(alpha: 0.7);
    final repeatOn = player.repeat != PlayerRepeat.off;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          IconButton(
            tooltip: player.shuffle ? 'Shuffle pornit' : 'Shuffle oprit',
            onPressed: player.toggleShuffle,
            icon: PlayerIconView(
              PlayerIcon.shuffle,
              size: 22,
              color: player.shuffle ? AppColors.green : idle,
            ),
          ),
          IconButton(
            tooltip: 'Anterioara',
            onPressed: player.previous,
            icon: const PlayerIconView(PlayerIcon.previous, size: 32),
          ),
          IconButton(
            tooltip: player.playing ? 'Pauză' : 'Redă',
            onPressed: player.toggle,
            style: IconButton.styleFrom(
              backgroundColor: Colors.white,
              fixedSize: const Size.square(66),
            ),
            icon: player.loading
                ? const SizedBox.square(
                    dimension: 24,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.5,
                      color: Colors.black,
                    ),
                  )
                : PlayerIconView(
                    player.playing ? PlayerIcon.pause : PlayerIcon.play,
                    size: 32,
                    color: Colors.black,
                  ),
          ),
          IconButton(
            tooltip: 'Următoarea',
            onPressed: player.next,
            icon: const PlayerIconView(PlayerIcon.next, size: 32),
          ),
          IconButton(
            tooltip: switch (player.repeat) {
              PlayerRepeat.off => 'Repeat oprit',
              PlayerRepeat.all => 'Repeat: toată lista',
              PlayerRepeat.one => 'Repeat: o piesă',
            },
            onPressed: player.cycleRepeat,
            icon: Badge(
              isLabelVisible: player.repeat == PlayerRepeat.one,
              label: const Text('1'),
              backgroundColor: AppColors.green,
              textColor: Colors.black,
              child: PlayerIconView(
                PlayerIcon.repeat,
                size: 22,
                color: repeatOn ? AppColors.green : idle,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
