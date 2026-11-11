package com.example.musicapp.controller;

import com.example.musicapp.model.Track;
import com.example.musicapp.repository.PlaylistRepository;
import com.example.musicapp.repository.TrackRepository;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.List;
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

    @GetMapping
    public List<Track> getAll() {
        return trackRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Track> getById(@PathVariable Long id) {
        return trackRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Track create(@Valid @RequestBody Track track) {
        return trackRepository.save(track);
    }

    @PostMapping("/{id}/upload")
    public ResponseEntity<Track> upload(@PathVariable Long id, @RequestParam("file") MultipartFile file)
            throws IOException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        Path dir = Paths.get("uploads");
        Files.createDirectories(dir);

        String filename = UUID.randomUUID() + ".mp3";
        Files.copy(file.getInputStream(), dir.resolve(filename));

        track.setFilePath(filename);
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
    public ResponseEntity<Track> uploadCover(@PathVariable Long id, @RequestParam("file") MultipartFile file)
            throws IOException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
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
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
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