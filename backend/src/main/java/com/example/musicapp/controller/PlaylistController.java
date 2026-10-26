package com.example.musicapp.controller;

import com.example.musicapp.model.Playlist;
import com.example.musicapp.model.Track;
import com.example.musicapp.repository.PlaylistRepository;
import com.example.musicapp.repository.TrackRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/playlists")
public class PlaylistController {

    private final PlaylistRepository playlistRepository;
    private final TrackRepository trackRepository;

    public PlaylistController(PlaylistRepository playlistRepository, TrackRepository trackRepository) {
        this.playlistRepository = playlistRepository;
        this.trackRepository = trackRepository;
    }

    @GetMapping
    public List<Playlist> getAll() {
        return playlistRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Playlist> getById(@PathVariable Long id) {
        return playlistRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Playlist create(@Valid @RequestBody Playlist playlist) {
        playlist.setTracks(new ArrayList<>()); // pornește mereu goală
        return playlistRepository.save(playlist);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!playlistRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        playlistRepository.deleteById(id); // piesele rămân, se șterg doar legăturile
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/tracks/{trackId}")
    @Transactional
    public ResponseEntity<Playlist> addTrack(@PathVariable Long id, @PathVariable Long trackId) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        Track track = trackRepository.findById(trackId).orElse(null);
        if (playlist == null || track == null) {
            return ResponseEntity.notFound().build();
        }
        boolean alreadyIn = playlist.getTracks().stream().anyMatch(t -> t.getId().equals(trackId));
        if (!alreadyIn) {
            playlist.getTracks().add(track);
        }
        return ResponseEntity.ok(playlistRepository.save(playlist));
    }

    @DeleteMapping("/{id}/tracks/{trackId}")
    @Transactional
    public ResponseEntity<Playlist> removeTrack(@PathVariable Long id, @PathVariable Long trackId) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        if (playlist == null) {
            return ResponseEntity.notFound().build();
        }
        playlist.getTracks().removeIf(t -> t.getId().equals(trackId));
        return ResponseEntity.ok(playlistRepository.save(playlist));
    }
}