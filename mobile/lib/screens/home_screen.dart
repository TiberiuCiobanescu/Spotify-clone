import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../models/track.dart';
import '../theme.dart';
import '../widgets/cover.dart';
import '../widgets/library_page.dart';
import '../widgets/track_list.dart';
import '../widgets/track_tile.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key, required this.library});

  final Library library;

  String get _greeting {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Bună dimineața';
    if (hour < 18) return 'Bună ziua';
    return 'Bună seara';
  }

  @override
  Widget build(BuildContext context) {
    final recent = library.recent.take(6).toList();

    return LibraryPage(
      library: library,
      header: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Align(
            alignment: Alignment.centerRight,
            child: _AccountButton(library: library),
          ),
          const SizedBox(height: 8),
          PageTitle(_greeting),
        ],
      ),
      slivers: [
        if (recent.isNotEmpty) ...[
          const _SectionTitle('Ascultate recent'),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            sliver: SliverGrid.builder(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
                mainAxisExtent: 56,
              ),
              itemCount: recent.length,
              itemBuilder: (context, index) =>
                  _RecentCard(library: library, track: recent[index]),
            ),
          ),
        ],
        const _SectionTitle('Toate piesele'),
        TrackSliverList(
          library: library,
          tracks: library.tracks,
          emptyText: 'Nu am găsit nicio piesă.',
        ),
      ],
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return SliverPadding(
      padding: const EdgeInsets.fromLTRB(16, 18, 16, 12),
      sliver: SliverToBoxAdapter(
        child: Text(
          text,
          style: const TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.3,
          ),
        ),
      ),
    );
  }
}

class _RecentCard extends StatelessWidget {
  const _RecentCard({required this.library, required this.track});

  final Library library;
  final Track track;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white.withValues(alpha: 0.08),
      borderRadius: BorderRadius.circular(6),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => playTrack(context, library, track, library.tracks),
        child: Row(
          children: [
            Cover(api: library.api, track: track, size: 56, radius: 0),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _line(track.title, 13, FontWeight.w600, AppColors.text),
                  _line(
                    track.artistLabel,
                    11.5,
                    FontWeight.w400,
                    AppColors.textMuted,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
          ],
        ),
      ),
    );
  }

  Widget _line(String text, double size, FontWeight weight, Color color) {
    return Text(
      text,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      // Cardul are înălțime fixă.
      textScaler: TextScaler.noScaling,
      style: TextStyle(fontSize: size, fontWeight: weight, color: color),
    );
  }
}

class _AccountButton extends StatelessWidget {
  const _AccountButton({required this.library});

  final Library library;

  @override
  Widget build(BuildContext context) {
    final name = library.api.username;

    return PopupMenuButton<String>(
      tooltip: 'Contul tău',
      color: AppColors.surface,
      position: PopupMenuPosition.under,
      onSelected: (_) => library.api.logout(),
      itemBuilder: (context) => [
        PopupMenuItem<String>(enabled: false, child: Text(name)),
        const PopupMenuItem<String>(
          value: 'logout',
          child: Text('Ieși din cont'),
        ),
      ],
      child: CircleAvatar(
        radius: 18,
        backgroundColor: AppColors.green,
        child: Text(
          name.isEmpty
              ? '?'
              : String.fromCharCode(name.runes.first).toUpperCase(),
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: Color(0xFF0B0C10),
          ),
        ),
      ),
    );
  }
}
