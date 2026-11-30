/// O piesă, exact cum o trimite backendul.
class Track {
  const Track({
    required this.id,
    required this.title,
    this.artist,
    this.coverPath,
    this.filePath,
    this.durationSeconds,
    this.owner,
    this.isPublic = true,
    this.liked = false,
  });

  factory Track.fromJson(Map<String, dynamic> json) {
    return Track(
      id: (json['id'] as num).toInt(),
      title: json['title'] as String? ?? 'Fără titlu',
      artist: json['artist'] as String?,
      coverPath: json['coverPath'] as String?,
      filePath: json['filePath'] as String?,
      durationSeconds: (json['durationSeconds'] as num?)?.toInt(),
      owner: json['owner'] as String?,
      // Backendul poate trimite câmpul ca "isPublic" sau lipsă.
      isPublic: json['isPublic'] as bool? ?? true,
      liked: json['liked'] as bool? ?? false,
    );
  }

  final int id;
  final String title;
  final String? artist;
  final String? coverPath;
  final String? filePath;
  final int? durationSeconds;
  final String? owner;
  final bool isPublic;
  final bool liked;

  /// Doar piesele cu fișier audio pot fi redate.
  bool get hasAudio => filePath != null;

  String get artistLabel {
    final name = artist?.trim() ?? '';
    return name.isEmpty ? 'Artist necunoscut' : name;
  }

  Track copyWith({bool? liked}) {
    return Track(
      id: id,
      title: title,
      artist: artist,
      coverPath: coverPath,
      filePath: filePath,
      durationSeconds: durationSeconds,
      owner: owner,
      isPublic: isPublic,
      liked: liked ?? this.liked,
    );
  }
}
