import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../player.dart';
import '../screens/now_playing_screen.dart';
import '../theme.dart';
import 'cover.dart';
import 'player_icons.dart';

/// Playerul mic de deasupra barei de jos.
class MiniPlayer extends StatelessWidget {
  const MiniPlayer({super.key, required this.library});

  final Library library;

  @override
  Widget build(BuildContext context) {
    final player = library.player;

    return ListenableBuilder(
      listenable: Listenable.merge([library, player]),
      builder: (context, _) {
        final current = player.current;
        if (current == null) return const SizedBox.shrink();

        final track = library.latest(current);
        final error = player.error;

        return Padding(
          padding: const EdgeInsets.fromLTRB(8, 0, 8, 4),
          child: GestureDetector(
            onTap: () => openNowPlaying(context, library),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 600),
              height: 58,
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(
                // Fundalul ia culoarea piesei, întunecată.
                color: Color.alphaBlend(
                  player.accent.withValues(alpha: 0.32),
                  const Color(0xFF121214),
                ),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Stack(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(8, 0, 4, 2),
                    child: Row(
                      children: [
                        Cover(api: library.api, track: track, size: 42),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              _line(
                                track.title,
                                14,
                                FontWeight.w600,
                                Colors.white,
                              ),
                              _line(
                                error ?? track.artistLabel,
                                12,
                                FontWeight.w400,
                                error == null
                                    ? Colors.white.withValues(alpha: 0.85)
                                    : AppColors.error,
                              ),
                            ],
                          ),
                        ),
                        _button(
                          'Anterioara',
                          player.previous,
                          const PlayerIconView(PlayerIcon.previous, size: 22),
                        ),
                        _button(
                          player.playing ? 'Pauză' : 'Redă',
                          player.toggle,
                          player.loading
                              ? const SizedBox.square(
                                  dimension: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : PlayerIconView(
                                  player.playing
                                      ? PlayerIcon.pause
                                      : PlayerIcon.play,
                                  size: 26,
                                ),
                        ),
                        _button(
                          'Următoarea',
                          player.next,
                          const PlayerIconView(PlayerIcon.next, size: 22),
                        ),
                      ],
                    ),
                  ),
                  Positioned(
                    left: 8,
                    right: 8,
                    bottom: 0,
                    child: _ProgressLine(player: player),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _line(String text, double size, FontWeight weight, Color color) {
    return Text(
      text,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      // Playerul are înălțime fixă.
      textScaler: TextScaler.noScaling,
      style: TextStyle(fontSize: size, fontWeight: weight, color: color),
    );
  }

  Widget _button(String label, VoidCallback onPressed, Widget icon) {
    return IconButton(
      tooltip: label,
      onPressed: onPressed,
      padding: EdgeInsets.zero,
      constraints: const BoxConstraints(minWidth: 40, minHeight: 44),
      icon: icon,
    );
  }
}

class _ProgressLine extends StatelessWidget {
  const _ProgressLine({required this.player});

  final MusicPlayer player;

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<Duration>(
      stream: player.positionStream,
      builder: (context, snapshot) {
        final seconds = player.current?.durationSeconds ?? 0;
        final position = snapshot.data ?? Duration.zero;
        final fraction = seconds > 0
            ? (position.inMilliseconds / (seconds * 1000)).clamp(0.0, 1.0)
            : 0.0;

        return Container(
          height: 2,
          color: Colors.white.withValues(alpha: 0.25),
          alignment: Alignment.centerLeft,
          child: FractionallySizedBox(
            widthFactor: fraction,
            heightFactor: 1,
            child: const ColoredBox(color: Colors.white),
          ),
        );
      },
    );
  }
}
