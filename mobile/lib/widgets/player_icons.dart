import 'package:material_ui/material_ui.dart';

/// Iconițele playerului, desenate la fel ca pe web (grilă 24x24).
enum PlayerIcon { play, pause, previous, next, shuffle, repeat, close }

class PlayerIconView extends StatelessWidget {
  const PlayerIconView(
    this.icon, {
    super.key,
    this.color = Colors.white,
    this.size = 24,
  });

  final PlayerIcon icon;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size.square(size),
      painter: _PlayerIconPainter(icon, color),
    );
  }
}

class _PlayerIconPainter extends CustomPainter {
  const _PlayerIconPainter(this.icon, this.color);

  final PlayerIcon icon;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 24, size.height / 24);

    final fill = Paint()..color = color;
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.9
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    void bar(double x, double width, double radius) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x, 5, width, 14),
          Radius.circular(radius),
        ),
        fill,
      );
    }

    void line(Path path) => canvas.drawPath(path, stroke);

    const one = Radius.circular(1);
    const soft = Radius.circular(1.3);
    const corner = Radius.circular(5);

    switch (icon) {
      case PlayerIcon.play:
        canvas.drawPath(
          Path()
            ..moveTo(8, 5.6)
            ..lineTo(8, 18.4)
            ..arcToPoint(
              const Offset(9.5, 19.26),
              radius: one,
              clockwise: false,
            )
            ..lineTo(19.7, 12.86)
            ..arcToPoint(
              const Offset(19.7, 11.14),
              radius: one,
              clockwise: false,
            )
            ..lineTo(9.5, 4.74)
            ..arcToPoint(const Offset(8, 5.6), radius: one, clockwise: false)
            ..close(),
          fill,
        );
      case PlayerIcon.pause:
        bar(6, 4.2, 1.2);
        bar(13.8, 4.2, 1.2);
      case PlayerIcon.previous:
        bar(5, 2.4, 1.1);
        canvas.drawPath(
          Path()
            ..moveTo(19, 6.3)
            ..lineTo(19, 17.7)
            ..arcToPoint(const Offset(17.45, 18.53), radius: one)
            ..lineTo(9.3, 13.1)
            ..arcToPoint(const Offset(9.3, 10.9), radius: soft)
            ..lineTo(17.45, 5.47)
            ..arcToPoint(const Offset(19, 6.3), radius: one)
            ..close(),
          fill,
        );
      case PlayerIcon.next:
        bar(16.6, 2.4, 1.1);
        canvas.drawPath(
          Path()
            ..moveTo(5, 6.3)
            ..lineTo(5, 17.7)
            ..arcToPoint(
              const Offset(6.55, 18.53),
              radius: one,
              clockwise: false,
            )
            ..lineTo(14.7, 13.1)
            ..arcToPoint(
              const Offset(14.7, 10.9),
              radius: soft,
              clockwise: false,
            )
            ..lineTo(6.55, 5.47)
            ..arcToPoint(const Offset(5, 6.3), radius: one, clockwise: false)
            ..close(),
          fill,
        );
      case PlayerIcon.shuffle:
        line(
          Path()
            ..moveTo(16, 4)
            ..lineTo(20, 4)
            ..lineTo(20, 8),
        );
        line(
          Path()
            ..moveTo(4, 19.5)
            ..lineTo(20, 4),
        );
        line(
          Path()
            ..moveTo(20, 16)
            ..lineTo(20, 20)
            ..lineTo(16, 20),
        );
        line(
          Path()
            ..moveTo(14.5, 14.5)
            ..lineTo(20, 20),
        );
        line(
          Path()
            ..moveTo(4, 4.5)
            ..lineTo(9, 9.5),
        );
      case PlayerIcon.repeat:
        line(
          Path()
            ..moveTo(17, 2.5)
            ..lineTo(20, 5.5)
            ..lineTo(17, 8.5),
        );
        line(
          Path()
            ..moveTo(4, 11.5)
            ..lineTo(4, 10.5)
            ..arcToPoint(const Offset(9, 5.5), radius: corner)
            ..lineTo(20, 5.5),
        );
        line(
          Path()
            ..moveTo(7, 21.5)
            ..lineTo(4, 18.5)
            ..lineTo(7, 15.5),
        );
        line(
          Path()
            ..moveTo(20, 12.5)
            ..lineTo(20, 13.5)
            ..arcToPoint(const Offset(15, 18.5), radius: corner)
            ..lineTo(4, 18.5),
        );
      case PlayerIcon.close:
        line(
          Path()
            ..moveTo(6, 6)
            ..lineTo(18, 18),
        );
        line(
          Path()
            ..moveTo(18, 6)
            ..lineTo(6, 18),
        );
    }
  }

  @override
  bool shouldRepaint(_PlayerIconPainter old) {
    return old.icon != icon || old.color != color;
  }
}
