import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../api.dart';
import '../theme.dart';
import '../widgets/library_page.dart';

const _gray = Color(0xFF8B8B93);

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.api});

  final ApiClient api;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _isRegister = false;
  bool _busy = false;
  bool _waking = false;
  String? _error;
  Timer? _wakingTimer;

  @override
  void initState() {
    super.initState();
    _wakeServer();
  }

  /// Pornim serverul cât timp utilizatorul scrie datele.
  Future<void> _wakeServer() async {
    _wakingTimer = Timer(const Duration(milliseconds: 1500), () {
      if (mounted) setState(() => _waking = true);
    });
    await widget.api.wakeUp();
    _wakingTimer?.cancel();
    if (mounted) setState(() => _waking = false);
  }

  @override
  void dispose() {
    _wakingTimer?.cancel();
    _usernameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy) return;

    final username = _usernameController.text.trim();
    final password = _passwordController.text;
    if (username.isEmpty || password.isEmpty) {
      setState(() => _error = 'Completează username-ul și parola.');
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      if (_isRegister) {
        await widget.api.register(username, password);
      } else {
        await widget.api.login(username, password);
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (e) {
      debugPrint('Eroare la autentificare: $e');
      if (mounted) {
        setState(() => _error = 'A apărut o eroare. Încearcă din nou.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final error = _error;

    return Scaffold(
      body: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment.topCenter,
            radius: 1.3,
            colors: [Color(0xFF14532D), Color(0xFF0B0B10)],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Container(
                constraints: const BoxConstraints(maxWidth: 400),
                padding: const EdgeInsets.all(28),
                decoration: BoxDecoration(
                  color: AppColors.surface.withValues(alpha: 0.94),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: 0.1),
                  ),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x99000000),
                      blurRadius: 60,
                      offset: Offset(0, 30),
                      spreadRadius: -20,
                    ),
                  ],
                ),
                child: AutofillGroup(child: _form(error)),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _form(String? error) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'Music App',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 30,
            fontWeight: FontWeight.w900,
            letterSpacing: -1,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          _isRegister ? 'Creează un cont nou' : 'Intră în contul tău',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 15, color: _gray),
        ),
        const SizedBox(height: 24),
        if (_waking) const ServerWakingBanner(horizontalMargin: 0),
        const _Label('Username'),
        TextField(
          controller: _usernameController,
          enabled: !_busy,
          autocorrect: false,
          enableSuggestions: false,
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.username],
          style: const TextStyle(fontSize: 15),
        ),
        const SizedBox(height: 16),
        const _Label('Parolă'),
        TextField(
          controller: _passwordController,
          enabled: !_busy,
          obscureText: true,
          textInputAction: TextInputAction.go,
          autofillHints: [
            _isRegister ? AutofillHints.newPassword : AutofillHints.password,
          ],
          onSubmitted: (_) => _submit(),
          style: const TextStyle(fontSize: 15),
        ),
        const SizedBox(height: 16),
        if (error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 14),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: const Color(0xFFFF4D4F).withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              error,
              style: const TextStyle(fontSize: 14, color: AppColors.error),
            ),
          ),
        FilledButton(
          onPressed: _busy ? null : _submit,
          child: Text(
            _busy ? 'Se încarcă...' : (_isRegister ? 'Creează cont' : 'Intră'),
          ),
        ),
        const SizedBox(height: 10),
        TextButton(
          onPressed: _busy
              ? null
              : () => setState(() {
                  _isRegister = !_isRegister;
                  _error = null;
                }),
          child: Text.rich(
            TextSpan(
              text: _isRegister ? 'Ai deja cont? ' : 'Nu ai cont? ',
              style: const TextStyle(color: _gray, fontSize: 14),
              children: [
                TextSpan(
                  text: _isRegister ? 'Intră în cont' : 'Înregistrează-te',
                  style: const TextStyle(
                    color: AppColors.green,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _Label extends StatelessWidget {
  const _Label(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(text, style: const TextStyle(fontSize: 13, color: _gray)),
    );
  }
}
