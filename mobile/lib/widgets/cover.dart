import 'package:material_ui/material_ui.dart';

import '../api.dart';
import '../models/track.dart';

/// Coperta piesei. Dacă lipsește, desenăm una colorată, ca pe web.
class Cover extends StatelessWidget {
  const Cover({
    super.key,
    required this.api,
    required this.track,
    required this.size,
    this.radius = 6,
  });

  final ApiClient api;
  final Track track;
  final double size;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final url = api.coverUrl(track);
    final fallback = _GeneratedCover(title: track.title, size: size);

    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox.square(
        dimension: size,
        child: url == null
            ? fallback
            : Image.network(
                url,
                fit: BoxFit.cover,
                // Decodăm imaginea la mărimea la care o afișăm.
                cacheWidth: (size * MediaQuery.devicePixelRatioOf(context))
                    .round(),
                errorBuilder: (context, error, stackTrace) => fallback,
              ),
      ),
    );
  }
}

class _GeneratedCover extends StatelessWidget {
  const _GeneratedCover({required this.title, required this.size});

  final String title;
  final double size;

  @override
  Widget build(BuildContext context) {
    // Aceeași formulă ca pe web, deci aceleași culori.
    var hue = 0;
    for (final rune in title.runes) {
      final unit = rune > 0xFFFF ? 0xD800 + ((rune - 0x10000) >> 10) : rune;
      hue = (hue * 31 + unit) % 360;
    }
    final clean = title.trim();
    final letter = clean.isEmpty
        ? '?'
        : String.fromCharCode(clean.runes.first).toUpperCase();

    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            HSLColor.fromAHSL(1, hue.toDouble(), 0.65, 0.42).toColor(),
            HSLColor.fromAHSL(
              1,
              ((hue + 45) % 360).toDouble(),
              0.70,
              0.22,
            ).toColor(),
          ],
        ),
      ),
      child: Center(
        child: Text(
          letter,
          style: TextStyle(
            fontSize: size * 0.4,
            fontWeight: FontWeight.w700,
            color: Colors.white.withValues(alpha: 0.9),
          ),
        ),
      ),
    );
  }
}
