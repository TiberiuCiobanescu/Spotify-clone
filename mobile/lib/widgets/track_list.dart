import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../models/track.dart';
import '../theme.dart';
import 'track_tile.dart';

/// Lista de piese, pentru folosit într-un CustomScrollView.
class TrackSliverList extends StatelessWidget {
  const TrackSliverList({
    super.key,
    required this.library,
    required this.tracks,
    required this.emptyText,
  });

  final Library library;
  final List<Track> tracks;
  final String emptyText;

  @override
  Widget build(BuildContext context) {
    if (tracks.isEmpty) {
      return SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        sliver: SliverToBoxAdapter(
          child: Text(
            emptyText,
            style: const TextStyle(color: AppColors.textMuted),
          ),
        ),
      );
    }

    return SliverPadding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      sliver: SliverList.builder(
        itemCount: tracks.length,
        itemBuilder: (context, index) {
          final track = tracks[index];
          return TrackTile(
            key: ValueKey(track.id),
            library: library,
            track: track,
            queue: tracks,
          );
        },
      ),
    );
  }
}
