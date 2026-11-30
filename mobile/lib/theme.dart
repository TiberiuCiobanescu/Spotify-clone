import 'package:material_ui/material_ui.dart';

/// Culorile de pe web, într-un singur loc.
class AppColors {
  static const green = Color(0xFF1ED760);
  static const background = Color(0xFF08090D);
  static const surface = Color(0xFF18181D);
  static const text = Color(0xFFF8FAFC);
  static const textMuted = Color(0xFF959DAB);
  static const error = Color(0xFFFF7875);
}

ThemeData buildAppTheme() {
  final scheme =
      ColorScheme.fromSeed(
        seedColor: AppColors.green,
        brightness: Brightness.dark,
      ).copyWith(
        primary: AppColors.green,
        onPrimary: Colors.black,
        surface: AppColors.background,
        onSurface: AppColors.text,
        error: AppColors.error,
      );

  OutlineInputBorder border(Color color) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(10),
    borderSide: BorderSide(color: color),
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.background,
    // Pe web nu există efectul de "val" la apăsare.
    splashFactory: NoSplash.splashFactory,
    inputDecorationTheme: InputDecorationThemeData(
      isDense: true,
      filled: true,
      fillColor: Colors.white.withValues(alpha: 0.06),
      hintStyle: const TextStyle(color: AppColors.textMuted),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      enabledBorder: border(Colors.white.withValues(alpha: 0.12)),
      disabledBorder: border(Colors.white.withValues(alpha: 0.12)),
      focusedBorder: border(AppColors.green),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(48),
        shape: const StadiumBorder(),
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: AppColors.surface,
      contentTextStyle: TextStyle(color: AppColors.text),
    ),
    progressIndicatorTheme: const ProgressIndicatorThemeData(
      color: AppColors.green,
    ),
  );
}
