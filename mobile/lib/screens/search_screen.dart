import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../theme.dart';
import '../widgets/library_page.dart';
import '../widgets/track_list.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key, required this.library});

  final Library library;

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final term = _controller.text.trim().toLowerCase();
    final results = widget.library.tracks.where((t) {
      return t.title.toLowerCase().contains(term) ||
          (t.artist?.toLowerCase().contains(term) ?? false);
    }).toList();

    return LibraryPage(
      library: widget.library,
      header: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const PageTitle('Caută'),
          TextField(
            controller: _controller,
            autocorrect: false,
            textInputAction: TextInputAction.search,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(
              hintText: 'Caută o piesă sau un artist',
              prefixIcon: const Icon(
                Icons.search_rounded,
                color: AppColors.textMuted,
              ),
              suffixIcon: term.isEmpty
                  ? null
                  : IconButton(
                      tooltip: 'Șterge',
                      icon: const Icon(Icons.close_rounded),
                      onPressed: () => setState(_controller.clear),
                    ),
            ),
          ),
          const SizedBox(height: 14),
        ],
      ),
      slivers: [
        TrackSliverList(
          library: widget.library,
          tracks: results,
          emptyText: 'Nu am găsit nicio piesă.',
        ),
      ],
    );
  }
}
