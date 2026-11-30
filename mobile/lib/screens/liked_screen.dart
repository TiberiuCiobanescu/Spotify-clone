import 'package:material_ui/material_ui.dart';

import '../library.dart';
import '../widgets/library_page.dart';
import '../widgets/track_list.dart';

class LikedScreen extends StatelessWidget {
  const LikedScreen({super.key, required this.library});

  final Library library;

  @override
  Widget build(BuildContext context) {
    return LibraryPage(
      library: library,
      header: const PageTitle('Piese apreciate'),
      slivers: [
        TrackSliverList(
          library: library,
          tracks: library.likedTracks,
          emptyText:
              'Încă nu ai apreciat nicio piesă. Apasă inima de lângă '
              'o piesă ca să o găsești aici.',
        ),
      ],
    );
  }
}
