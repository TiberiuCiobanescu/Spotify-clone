package com.example.musicapp.controller;

import com.example.musicapp.model.Track;
import com.example.musicapp.repository.PlaylistRepository;
import com.example.musicapp.repository.TrackRepository;
import com.example.musicapp.util.Mp3Reader;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/tracks")
public class TrackController {
    private final TrackRepository trackRepository;
    private final PlaylistRepository playlistRepository;

    public TrackController(TrackRepository trackRepository, PlaylistRepository playlistRepository) {
        this.trackRepository = trackRepository;
        this.playlistRepository = playlistRepository;
    }

    // Doar proprietarul piesei are voie să o modifice
    private static boolean isOwner(Track track, Authentication auth) {
        return auth != null && auth.getName().equals(track.getOwner());
    }

    @GetMapping
    public List<Track> getAll() {
        return trackRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Track> getById(@PathVariable Long id) {
        return trackRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Track create(@Valid @RequestBody Track track, Authentication auth) {
        track.setId(null);
        track.setOwner(auth.getName()); // proprietarul vine din token, nu din ce trimite clientul
        return trackRepository.save(track);
    }

    // ---------- Editare (titlu și artist) ----------

    @PutMapping("/{id}")
    public ResponseEntity<Track> update(@PathVariable Long id, @RequestBody Track body, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (body.getTitle() == null || body.getTitle().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        track.setTitle(body.getTitle().trim());
        track.setArtist(body.getArtist() == null || body.getArtist().isBlank() ? null : body.getArtist().trim());
        return ResponseEntity.ok(trackRepository.save(track));
    }

    // ---------- Citirea informațiilor din MP3 ----------

    // Folosit de formular: citește titlul, artistul și durata înainte să creezi piesa
    @PostMapping("/analyze")
    public ResponseEntity<Map<String, Object>> analyze(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        Path tmp = Files.createTempFile("analyze-", ".mp3");
        try {
            Files.copy(file.getInputStream(), tmp, StandardCopyOption.REPLACE_EXISTING);
            Mp3Reader.Info info = Mp3Reader.read(tmp);

            Map<String, Object> body = new HashMap<>();
            body.put("title", info.title());
            body.put("artist", info.artist());
            body.put("durationSeconds", info.durationSeconds());
            body.put("hasCover", info.cover() != null && info.cover().length > 0);
            return ResponseEntity.ok(body);
        } finally {
            Files.deleteIfExists(tmp);
        }
    }

    // O singură dată, pentru piesele deja încărcate: completează durata și coperta din MP3
    @GetMapping("/refresh-metadata")
    public Map<String, Integer> refreshMetadata() {
        int updated = 0;
        for (Track track : trackRepository.findAll()) {
            if (track.getFilePath() == null) continue;
            Path file = Paths.get("uploads").resolve(track.getFilePath());
            if (!Files.exists(file)) continue;
            if (track.getDurationSeconds() != null && track.getCoverPath() != null) continue;

            Mp3Reader.Info info = Mp3Reader.read(file);
            boolean changed = false;

            if (track.getDurationSeconds() == null && info.durationSeconds() != null) {
                track.setDurationSeconds(info.durationSeconds());
                changed = true;
            }
            if (track.getCoverPath() == null) {
                try {
                    String cover = saveEmbeddedCover(info.cover(), info.coverMime());
                    if (cover != null) {
                        track.setCoverPath(cover);
                        changed = true;
                    }
                } catch (IOException e) {
                    e.printStackTrace();
                }
            }
            if (changed) {
                trackRepository.save(track);
                updated++;
            }
        }
        return Map.of("updated", updated);
    }

    // ---------- Fișierul audio ----------

    @PostMapping("/{id}/upload")
    public ResponseEntity<Track> upload(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                        Authentication auth) throws IOException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        Path dir = Paths.get("uploads");
        Files.createDirectories(dir);

        String filename = UUID.randomUUID() + ".mp3";
        Path saved = dir.resolve(filename);
        Files.copy(file.getInputStream(), saved);
        track.setFilePath(filename);

        // Completăm automat ce lipsește, din etichetele MP3-ului
        Mp3Reader.Info info = Mp3Reader.read(saved);
        if (track.getDurationSeconds() == null && info.durationSeconds() != null) {
            track.setDurationSeconds(info.durationSeconds());
        }
        if (track.getCoverPath() == null) {
            String cover = saveEmbeddedCover(info.cover(), info.coverMime());
            if (cover != null) {
                track.setCoverPath(cover);
            }
        }
        return ResponseEntity.ok(trackRepository.save(track));
    }

    @GetMapping("/{id}/stream")
    public ResponseEntity<Resource> stream(@PathVariable Long id) throws MalformedURLException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null || track.getFilePath() == null) {
            return ResponseEntity.notFound().build();
        }

        Path file = Paths.get("uploads").resolve(track.getFilePath());
        Resource resource = new UrlResource(file.toUri());
        if (!resource.exists()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("audio/mpeg"))
                .body(resource);
    }

    // ---------- Coperta piesei ----------

    @PostMapping("/{id}/cover")
    public ResponseEntity<Track> uploadCover(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                             Authentication auth) throws IOException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        String ext = coverExtension(file.getContentType());
        if (file.isEmpty() || ext == null) {
            return ResponseEntity.badRequest().build(); // doar jpg, png sau webp
        }

        Path dir = Paths.get("uploads", "covers");
        Files.createDirectories(dir);
        String filename = UUID.randomUUID() + ext;
        Files.copy(file.getInputStream(), dir.resolve(filename));

        deleteCoverFile(track); // scoatem coperta veche, dacă exista
        track.setCoverPath(filename);
        return ResponseEntity.ok(trackRepository.save(track));
    }

    @GetMapping("/{id}/cover")
    public ResponseEntity<Resource> cover(@PathVariable Long id) throws MalformedURLException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null || track.getCoverPath() == null) {
            return ResponseEntity.notFound().build();
        }
        Path file = Paths.get("uploads", "covers").resolve(track.getCoverPath());
        Resource resource = new UrlResource(file.toUri());
        if (!resource.exists()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(coverMime(track.getCoverPath())))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)))
                .body(resource);
    }

    // Salvează poza găsită în MP3 și întoarce numele fișierului (sau null dacă nu e nicio poză)
    private String saveEmbeddedCover(byte[] data, String mime) throws IOException {
        if (data == null || data.length == 0) return null;
        String ext = mime != null && mime.toLowerCase().contains("png") ? ".png" : ".jpg";
        Path dir = Paths.get("uploads", "covers");
        Files.createDirectories(dir);
        String filename = UUID.randomUUID() + ext;
        Files.write(dir.resolve(filename), data);
        return filename;
    }

    private static String coverExtension(String contentType) {
        if (contentType == null) return null;
        return switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> null;
        };
    }

    private static String coverMime(String filename) {
        if (filename.endsWith(".png")) return "image/png";
        if (filename.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    private void deleteCoverFile(Track track) {
        if (track.getCoverPath() == null) return;
        try {
            Files.deleteIfExists(Paths.get("uploads", "covers").resolve(track.getCoverPath()));
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    // ---------- Piese apreciate ----------

    @PutMapping("/{id}/like")
    public ResponseEntity<Track> setLiked(@PathVariable Long id, @RequestParam boolean liked) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        track.setLiked(liked);
        return ResponseEntity.ok(trackRepository.save(track));
    }

    // ---------- Ștergere ----------

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Întâi baza de date: scoatem piesa din playlisturi, apoi o ștergem
        playlistRepository.removeTrackFromAll(id);
        trackRepository.deleteById(id);

        // Abia apoi fișierele de pe disc
        if (track.getFilePath() != null) {
            try {
                Files.deleteIfExists(Paths.get("uploads").resolve(track.getFilePath()));
            } catch (IOException e) {
                e.printStackTrace();
            }
        }
        deleteCoverFile(track);

        return ResponseEntity.noContent().build();
    }
}