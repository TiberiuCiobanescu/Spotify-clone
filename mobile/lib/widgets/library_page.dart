import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../theme.dart';

/// Scheletul comun al paginilor: gradient verde sus, tragere în jos pentru
/// reîncărcare și mesajele de încărcare sau eroare.
class LibraryPage extends StatelessWidget {
  const LibraryPage({
    super.key,
    required this.library,
    required this.header,
    required this.slivers,
  });

  final Library library;
  final Widget header;
  final List<Widget> slivers;

  @override
  Widget build(BuildContext context) {
    final hasData = library.tracks.isNotEmpty;
    final error = library.error;

    return Stack(
      children: [
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          height: 340,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  AppColors.green.withValues(alpha: 0.18),
                  AppColors.green.withValues(alpha: 0),
                ],
              ),
            ),
          ),
        ),
        SafeArea(
          bottom: false,
          child: RefreshIndicator(
            onRefresh: library.load,
            child: CustomScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              slivers: [
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                  sliver: SliverToBoxAdapter(child: header),
                ),
                if (library.slow)
                  const SliverToBoxAdapter(child: ServerWakingBanner()),
                if (error != null)
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        children: [
                          Text(error, textAlign: TextAlign.center),
                          TextButton(
                            onPressed: library.load,
                            child: const Text('Încearcă din nou'),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (library.loading && !hasData)
                  const SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.all(48),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  )
                else if (error == null || hasData)
                  ...slivers,
                const SliverToBoxAdapter(child: SizedBox(height: 24)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class ServerWakingBanner extends StatelessWidget {
  const ServerWakingBanner({super.key, this.horizontalMargin = 16});

  final double horizontalMargin;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: EdgeInsets.fromLTRB(horizontalMargin, 0, horizontalMargin, 16),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.green.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(12),
      ),
      child: const Row(
        children: [
          Icon(Icons.circle, size: 9, color: AppColors.green),
          SizedBox(width: 10),
          Expanded(
            child: Text(
              'Se pornește serverul. Prima dată poate dura până la un minut.',
              style: TextStyle(fontSize: 14),
            ),
          ),
        ],
      ),
    );
  }
}

class PageTitle extends StatelessWidget {
  const PageTitle(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Text(
        text,
        style: const TextStyle(
          fontSize: 28,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.7,
          height: 1.15,
        ),
      ),
    );
  }
}
