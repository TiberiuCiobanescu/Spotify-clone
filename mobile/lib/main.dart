import 'package:material_ui/material_ui.dart';

import 'api.dart';
import 'screens/login_screen.dart';
import 'screens/main_screen.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final api = ApiClient();
  await api.loadSession(); // citește tokenul salvat, dacă există

  runApp(MusicApp(api: api));
}

class MusicApp extends StatelessWidget {
  const MusicApp({super.key, required this.api});

  final ApiClient api;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Music App',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      // Când te loghezi sau te deloghezi, ecranul se schimbă singur.
      home: ListenableBuilder(
        listenable: api,
        builder: (context, _) {
          return api.isLoggedIn ? MainScreen(api: api) : LoginScreen(api: api);
        },
      ),
    );
  }
}
