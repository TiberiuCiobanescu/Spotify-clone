package com.example.musicapp.controller;

import com.example.musicapp.model.Track;
import com.example.musicapp.repository.TrackRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;

import java.net.MalformedURLException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/tracks")
public class TrackController {
    private final TrackRepository trackRepository;

    public TrackController(TrackRepository trackRepository) {
        this.trackRepository = trackRepository;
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

  @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }

        // Ștergem fișierul fizic de pe disc dacă există o cale asociată
        if (track.getFilePath() != null) {
            try {
                Path file = Paths.get("uploads").resolve(track.getFilePath());
                Files.deleteIfExists(file);
            } catch (IOException e) {
                // Dacă apare o eroare la ștergerea fișierului, o putem ignora sau loga, 
                // dar continuăm ștergerea din baza de date
                e.printStackTrace();
            }
        }

        trackRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
