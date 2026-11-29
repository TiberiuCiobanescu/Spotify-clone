import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';

/// Ecran temporar: arată că tokenul funcționează, listând piesele.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.api});

  final ApiClient api;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late Future<List<Map<String, dynamic>>> _tracks;

  @override
  void initState() {
    super.initState();
    _tracks = widget.api.getTracks();
  }

  void _reload() {
    setState(() {
      _tracks = widget.api.getTracks();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Salut, ${widget.api.username}'),
        actions: [
          IconButton(
            tooltip: 'Reîncarcă',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _reload,
          ),
          IconButton(
            tooltip: 'Deconectare',
            icon: const Icon(Icons.logout_rounded),
            onPressed: widget.api.logout,
          ),
        ],
      ),
      body: FutureBuilder<List<Map<String, dynamic>>>(
        future: _tracks,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('${snapshot.error}', textAlign: TextAlign.center),
                    const SizedBox(height: 12),
                    TextButton(
                      onPressed: _reload,
                      child: const Text('Încearcă din nou'),
                    ),
                  ],
                ),
              ),
            );
          }

          final tracks = snapshot.data ?? [];
          if (tracks.isEmpty) {
            return const Center(child: Text('Nu există piese încă.'));
          }

          return ListView.builder(
            itemCount: tracks.length,
            itemBuilder: (context, index) {
              final track = tracks[index];
              return ListTile(
                leading: const Icon(
                  Icons.music_note_outlined,
                  color: AppColors.textMuted,
                ),
                title: Text('${track['title'] ?? 'Fără titlu'}'),
                subtitle: Text(
                  '${track['artist'] ?? 'Artist necunoscut'}',
                  style: const TextStyle(color: AppColors.textMuted),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
