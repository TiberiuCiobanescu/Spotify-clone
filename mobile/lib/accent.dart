import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import 'models/track.dart';

/// Culoarea playerului, luată din copertă (aceeași metodă ca pe web).
const defaultAccent = Color(0xFF1ED760);

final Map<String, Color> _cache = {};

Future<Color> accentFor(Track track, String? coverUrl) async {
  final key = '${track.id}:${track.coverPath ?? ''}';
  final hit = _cache[key];
  if (hit != null) return hit;

  if (coverUrl != null) {
    try {
      return _cache[key] = _normalize(await _average(coverUrl));
    } catch (error) {
      debugPrint('Culoarea copertei nu a putut fi citită: $error');
    }
  }
  return _fromTitle(track.title);
}

/// Fără copertă: culoarea vine din titlu.
Color _fromTitle(String title) {
  var hue = 0;
  for (final unit in title.codeUnits) {
    hue = (hue * 31 + unit) % 360;
  }
  return HSLColor.fromAHSL(1, hue.toDouble(), 0.7, 0.55).toColor();
}

/// Culoarea trebuie să se vadă bine pe fundal închis.
Color _normalize(Color color) {
  final hsl = HSLColor.fromColor(color);
  return hsl
      .withSaturation(math.max(hsl.saturation, 0.55))
      .withLightness(hsl.lightness.clamp(0.5, 0.66))
      .toColor();
}

/// Media culorilor; pixelii colorați contează mai mult decât cei gri.
Future<Color> _average(String url) async {
  final image = await _load(
    ResizeImage(NetworkImage(url), width: 24, height: 24),
  );
  final data = await image.toByteData();
  image.dispose();
  if (data == null) throw StateError('Imagine goală');

  var r = 0.0, g = 0.0, b = 0.0, total = 0.0;
  for (var i = 0; i + 3 < data.lengthInBytes; i += 4) {
    final red = data.getUint8(i);
    final green = data.getUint8(i + 1);
    final blue = data.getUint8(i + 2);
    final high = math.max(red, math.max(green, blue));
    final low = math.min(red, math.min(green, blue));
    final weight = 0.1 + (high - low) / 255;
    r += red * weight;
    g += green * weight;
    b += blue * weight;
    total += weight;
  }
  return Color.fromARGB(
    255,
    (r / total).round(),
    (g / total).round(),
    (b / total).round(),
  );
}

Future<ui.Image> _load(ImageProvider provider) {
  final completer = Completer<ui.Image>();
  final stream = provider.resolve(ImageConfiguration.empty);

  late final ImageStreamListener listener;
  listener = ImageStreamListener(
    (info, _) {
      if (!completer.isCompleted) completer.complete(info.image.clone());
      info.dispose();
      stream.removeListener(listener);
    },
    onError: (error, stackTrace) {
      if (!completer.isCompleted) completer.completeError(error);
      stream.removeListener(listener);
    },
  );
  stream.addListener(listener);
  return completer.future;
}
