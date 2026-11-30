import 'package:material_ui/material_ui.dart';

/// Aceleași iconițe ca pe web (grilă 24x24, linie subțire).
enum AppIcon { home, search, heart, stats, library }

class AppIconView extends StatelessWidget {
  const AppIconView(
    this.icon, {
    super.key,
    required this.color,
    this.size = 24,
    this.filled = false,
  });

  final AppIcon icon;
  final Color color;
  final double size;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size.square(size),
      painter: _IconPainter(icon, color, filled),
    );
  }
}

class _IconPainter extends CustomPainter {
  const _IconPainter(this.icon, this.color, this.filled);

  final AppIcon icon;
  final Color color;
  final bool filled;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 24, size.height / 24);

    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = filled ? 2.2 : 1.8
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final fill = Paint()..color = color;

    // Formele care se umplu când pagina e cea curentă.
    void shape(Path path) {
      if (filled) canvas.drawPath(path, fill);
      canvas.drawPath(path, stroke);
    }

    const one = Radius.circular(1);
    const heart = Radius.circular(4.4);

    switch (icon) {
      case AppIcon.home:
        shape(
          Path()
            ..moveTo(4, 10.5)
            ..lineTo(12, 4)
            ..lineTo(20, 10.5)
            ..lineTo(20, 19)
            ..arcToPoint(const Offset(19, 20), radius: one)
            ..lineTo(14.5, 20)
            ..lineTo(14.5, 14.5)
            ..lineTo(9.5, 14.5)
            ..lineTo(9.5, 20)
            ..lineTo(5, 20)
            ..arcToPoint(const Offset(4, 19), radius: one)
            ..close(),
        );
      case AppIcon.search:
        canvas.drawCircle(const Offset(11, 11), 6.5, stroke);
        canvas.drawLine(const Offset(20, 20), const Offset(15.8, 15.8), stroke);
      case AppIcon.heart:
        shape(
          Path()
            ..moveTo(12, 20)
            ..cubicTo(12, 20, 4.5, 15.4, 4.5, 9.9)
            ..arcToPoint(const Offset(12, 7.2), radius: heart)
            ..arcToPoint(const Offset(19.5, 9.9), radius: heart)
            ..cubicTo(19.5, 15.4, 12, 20, 12, 20)
            ..close(),
        );
      case AppIcon.stats:
        for (final rect in const [
          Rect.fromLTWH(4, 12, 4, 8),
          Rect.fromLTWH(10, 5, 4, 15),
          Rect.fromLTWH(16, 9, 4, 11),
        ]) {
          shape(
            Path()..addRRect(
              RRect.fromRectAndRadius(rect, const Radius.circular(1.2)),
            ),
          );
        }
      case AppIcon.library:
        canvas.drawLine(const Offset(5, 4), const Offset(5, 20), stroke);
        canvas.drawLine(const Offset(10, 4), const Offset(10, 20), stroke);
        shape(
          Path()
            ..moveTo(14.5, 5.2)
            ..lineTo(17.7, 4.3)
            ..lineTo(21.3, 19.2)
            ..lineTo(18.1, 20)
            ..close(),
        );
    }
  }

  @override
  bool shouldRepaint(_IconPainter old) {
    return old.icon != icon || old.color != color || old.filled != filled;
  }
}
