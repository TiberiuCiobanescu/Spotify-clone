import 'package:material_ui/material_ui.dart';

import '../api.dart';
import '../library.dart';
import '../theme.dart';
import '../widgets/app_icons.dart';
import '../widgets/mini_player.dart';
import 'home_screen.dart';
import 'liked_screen.dart';
import 'search_screen.dart';

/// Ecranul principal: cele cinci pagini și bara de jos.
class MainScreen extends StatefulWidget {
  const MainScreen({super.key, required this.api});

  final ApiClient api;

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  late final Library _library = Library(widget.api);
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _library.load();
  }

  @override
  void dispose() {
    _library.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: ListenableBuilder(
        listenable: Listenable.merge([_library, _library.player]),
        // IndexedStack păstrează poziția derulării în fiecare pagină.
        builder: (context, _) => IndexedStack(
          index: _index,
          children: [
            HomeScreen(library: _library),
            SearchScreen(library: _library),
            LikedScreen(library: _library),
            const _ComingSoon(title: 'Statistici'),
            const _ComingSoon(title: 'Biblioteca'),
          ],
        ),
      ),
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          MiniPlayer(library: _library),
          _BottomNav(
            index: _index,
            onChanged: (index) {
              FocusScope.of(context).unfocus();
              setState(() => _index = index);
            },
          ),
        ],
      ),
    );
  }
}

class _BottomNav extends StatelessWidget {
  const _BottomNav({required this.index, required this.onChanged});

  final int index;
  final ValueChanged<int> onChanged;

  static const _items = [
    (AppIcon.home, 'Acasă'),
    (AppIcon.search, 'Caută'),
    (AppIcon.heart, 'Apreciate'),
    (AppIcon.stats, 'Statistici'),
    (AppIcon.library, 'Biblioteca'),
  ];

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: AppColors.background,
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 64,
          child: Row(
            children: [
              for (var i = 0; i < _items.length; i++) Expanded(child: _item(i)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _item(int i) {
    final (icon, label) = _items[i];
    final active = i == index;
    final color = active
        ? AppColors.text
        : AppColors.text.withValues(alpha: 0.6);

    return Semantics(
      button: true,
      selected: active,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => onChanged(i),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            AppIconView(icon, color: color, filled: active),
            const SizedBox(height: 4),
            Text(
              label,
              maxLines: 1,
              // Eticheta nu crește cu textul mare, ca să încapă cinci.
              textScaler: TextScaler.noScaling,
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ComingSoon extends StatelessWidget {
  const _ComingSoon({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Text(
        '$title: urmează într-un pas viitor.',
        style: const TextStyle(color: AppColors.textMuted),
      ),
    );
  }
}
