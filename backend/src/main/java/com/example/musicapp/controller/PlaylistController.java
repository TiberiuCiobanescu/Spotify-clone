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

    public record RenameRequest(String name) {
    }

    // ---------- Ajutoare ----------

    private static boolean isOwner(Playlist playlist, Authentication auth) {
        return auth != null && playlist.getOwner() != null && playlist.getOwner().equals(auth.getName());
    }

    // Ce trimitem frontendului: o copie a playlistului, fără piesele private ale altora,
    // cu inimioarele completate. Copia nu schimbă nimic în baza de date.
    private Playlist view(Playlist playlist, Authentication auth) {
        Set<Long> likedIds = trackLikeRepository.findByUsername(auth.getName()).stream()
                .map(TrackLike::getTrackId)
                .collect(Collectors.toSet());

        List<Track> visible = playlist.getTracks().stream()
                .filter(t -> TrackController.canSee(t, auth))
                .collect(Collectors.toCollection(ArrayList::new));
        visible.forEach(t -> t.setLiked(likedIds.contains(t.getId())));

        Playlist copy = new Playlist();
        copy.setId(playlist.getId());
        copy.setName(playlist.getName());
        copy.setOwner(playlist.getOwner());
        copy.setTracks(visible);
        return copy;
    }

    // ---------- Citire ----------

    @GetMapping
    public List<Playlist> getAll(Authentication auth) {
        return playlistRepository.findByOwnerOrderByIdAsc(auth.getName()).stream()
                .map(p -> view(p, auth))
                .toList();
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
        return ResponseEntity.ok(view(playlist, auth));
    }

    // ---------- Creare, redenumire și ștergere ----------

    @PostMapping
    public Playlist create(@Valid @RequestBody Playlist playlist, Authentication auth) {
        playlist.setId(null);
        playlist.setOwner(auth.getName());
        playlist.setTracks(new ArrayList<>()); // pornește mereu goală
        return view(playlistRepository.save(playlist), auth);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Playlist> rename(@PathVariable Long id, @RequestBody RenameRequest req,
                                           Authentication auth) {
        Playlist playlist = playlistRepository.findById(id).orElse(null);
        if (playlist == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(playlist, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        String name = req.name() == null ? "" : req.name().trim();
        if (name.isEmpty() || name.length() > 60) {
            return ResponseEntity.badRequest().build();
        }
        playlist.setName(name);
        return ResponseEntity.ok(view(playlistRepository.save(playlist), auth));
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
        // o piesă privată a altcuiva se comportă ca și cum n-ar exista
        if (playlist == null || track == null || !TrackController.canSee(track, auth)) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(playlist, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        boolean alreadyIn = playlist.getTracks().stream().anyMatch(t -> t.getId().equals(trackId));
        if (!alreadyIn) {
            playlist.getTracks().add(track);
        }
        return ResponseEntity.ok(view(playlistRepository.save(playlist), auth));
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
        return ResponseEntity.ok(view(playlistRepository.save(playlist), auth));
    }
}