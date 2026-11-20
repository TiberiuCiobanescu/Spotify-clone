package com.example.musicapp.controller;

import com.example.musicapp.model.Playlist;
import com.example.musicapp.model.Track;
import com.example.musicapp.model.TrackLike;
import com.example.musicapp.repository.PlaylistRepository;
import com.example.musicapp.repository.TrackLikeRepository;
import com.example.musicapp.repository.TrackRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/playlists")
public class PlaylistController {

    private final PlaylistRepository playlistRepository;
    private final TrackRepository trackRepository;
    private final TrackLikeRepository trackLikeRepository;

    public PlaylistController(PlaylistRepository playlistRepository,
                              TrackRepository trackRepository,
                              TrackLikeRepository trackLikeRepository) {
        this.playlistRepository = playlistRepository;
        this.trackRepository = trackRepository;
        this.trackLikeRepository = trackLikeRepository;
    }

    // ---------- Ajutoare ----------

    private static boolean isOwner(Playlist playlist, Authentication auth) {
        return auth != null && playlist.getOwner() != null && playlist.getOwner().equals(auth.getName());
    }

    // Completează inimioarele pieselor din playlist după like-urile utilizatorului curent
    private Playlist mark(Playlist playlist, Authentication auth) {
        Set<Long> likedIds = trackLikeRepository.findByUsername(auth.getName()).stream()
                .map(TrackLike::getTrackId)
                .collect(Collectors.toSet());
        playlist.getTracks().forEach(t -> t.setLiked(likedIds.contains(t.getId())));
        return playlist;
    }

    // ---------- Citire ----------

    @GetMapping
    public List<Playlist> getAll(Authentication auth) {
        List<Playlist> mine = playlistRepository.findByOwnerOrderByIdAsc(auth.getName());
        mine.forEach(p -> mark(p, auth));
        return mine;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Playlist> getById(@PathVariable Long id, Authentication auth) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        if (playlist == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(playlist, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(mark(playlist, auth));
    }

    // ---------- Creare și ștergere ----------

    @PostMapping
    public Playlist create(@Valid @RequestBody Playlist playlist, Authentication auth) {
        playlist.setId(null);
        playlist.setOwner(auth.getName());
        playlist.setTracks(new ArrayList<>()); // pornește mereu goală
        return mark(playlistRepository.save(playlist), auth);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        if (playlist == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(playlist, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        playlistRepository.deleteById(id); // piesele rămân, se șterg doar legăturile
        return ResponseEntity.noContent().build();
    }

    // ---------- Piesele din playlist ----------

    @PostMapping("/{id}/tracks/{trackId}")
    @Transactional
    public ResponseEntity<Playlist> addTrack(@PathVariable Long id, @PathVariable Long trackId,
                                             Authentication auth) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        Track track = trackRepository.findById(trackId).orElse(null);
        if (playlist == null || track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(playlist, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        boolean alreadyIn = playlist.getTracks().stream().anyMatch(t -> t.getId().equals(trackId));
        if (!alreadyIn) {
            playlist.getTracks().add(track);
        }
        return ResponseEntity.ok(mark(playlistRepository.save(playlist), auth));
    }

    @DeleteMapping("/{id}/tracks/{trackId}")
    @Transactional
    public ResponseEntity<Playlist> removeTrack(@PathVariable Long id, @PathVariable Long trackId,
                                                Authentication auth) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        if (playlist == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(playlist, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        playlist.getTracks().removeIf(t -> t.getId().equals(trackId));
        return ResponseEntity.ok(mark(playlistRepository.save(playlist), auth));
    }
}