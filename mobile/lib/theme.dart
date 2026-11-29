import 'package:flutter/material.dart';

/// Toate culorile aplicației, într-un singur loc.
class AppColors {
  static const green = Color(0xFF1ED760);
  static const background = Color(0xFF121212);
  static const field = Color(0xFF1F1F1F);
  static const border = Color(0xFF333333);
  static const textMuted = Color(0xFFA7A7A7);
  static const error = Color(0xFFF15E6C);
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
        onSurface: Colors.white,
        error: AppColors.error,
      );

  OutlineInputBorder border(Color color) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(8),
    borderSide: BorderSide(color: color),
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.background,
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.background,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.field,
      labelStyle: const TextStyle(color: AppColors.textMuted),
      enabledBorder: border(AppColors.border),
      disabledBorder: border(AppColors.border),
      focusedBorder: border(Colors.white),
      errorBorder: border(AppColors.error),
      focusedErrorBorder: border(AppColors.error),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(52),
        shape: const StadiumBorder(),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: Colors.white),
    ),
  );
}
