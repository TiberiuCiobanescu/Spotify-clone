import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../models/track.dart';
import '../theme.dart';
import 'app_icons.dart';
import 'cover.dart';

/// Un rând din lista de piese.
class TrackTile extends StatelessWidget {
  const TrackTile({
    super.key,
    required this.library,
    required this.track,
    required this.queue,
  });

  final Library library;
  final Track track;

  /// Lista pe care merg „următoarea” și „anterioara”.
  final List<Track> queue;

  Future<void> _toggleLike(BuildContext context) async {
    final messenger = ScaffoldMessenger.of(context);
    final error = await library.toggleLike(track);
    if (error != null) {
      messenger.showSnackBar(SnackBar(content: Text(error)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final isCurrent = library.player.current?.id == track.id;

    return InkWell(
      onTap: () => playTrack(context, library, track, queue),
      borderRadius: BorderRadius.circular(10),
      highlightColor: Colors.white.withValues(alpha: 0.07),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 64),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(8, 6, 0, 6),
          child: Row(
            children: [
              Cover(api: library.api, track: track, size: 48),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      track.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        letterSpacing: -0.15,
                        color: isCurrent ? AppColors.green : AppColors.text,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      track.artistLabel,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: track.liked
                    ? 'Elimină din Piese apreciate'
                    : 'Adaugă la Piese apreciate',
                onPressed: () => _toggleLike(context),
                icon: AppIconView(
                  AppIcon.heart,
                  size: 22,
                  filled: track.liked,
                  color: track.liked ? AppColors.green : AppColors.textMuted,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Pornește piesa sau explică de ce nu se poate.
void playTrack(
  BuildContext context,
  Library library,
  Track track,
  List<Track> queue,
) {
  final message = library.player.play(track, queue);
  if (message != null) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }
}
