package com.example.musicapp.controller;

import com.example.musicapp.model.PlayHistory;
import com.example.musicapp.model.Track;
import com.example.musicapp.model.TrackLike;
import com.example.musicapp.repository.PlayHistoryRepository;
import com.example.musicapp.repository.TrackLikeRepository;
import com.example.musicapp.repository.TrackRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final PlayHistoryRepository historyRepository;
    private final TrackRepository trackRepository;
    private final TrackLikeRepository trackLikeRepository;

    public HistoryController(PlayHistoryRepository historyRepository,
                             TrackRepository trackRepository,
                             TrackLikeRepository trackLikeRepository) {
        this.historyRepository = historyRepository;
        this.trackRepository = trackRepository;
        this.trackLikeRepository = trackLikeRepository;
    }

    // Frontendul apelează asta când pornești o piesă
    @PostMapping("/{trackId}")
    public ResponseEntity<Void> record(@PathVariable Long trackId, Authentication auth) {
        if (!trackRepository.existsById(trackId)) {
            return ResponseEntity.notFound().build();
        }
        historyRepository.save(new PlayHistory(auth.getName(), trackId));
        return ResponseEntity.noContent().build();
    }

    // Ultimele piese ascultate de utilizatorul curent: cele mai noi primele, fără dubluri, maxim 20
    @GetMapping("/recent")
    public List<Track> recent(Authentication auth) {
        List<Long> ids = historyRepository.findTop100ByUsernameOrderByPlayedAtDesc(auth.getName())
                .stream()
                .map(PlayHistory::getTrackId)
                .distinct()
                .limit(20)
                .toList();

        Map<Long, Track> byId = trackRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Track::getId, Function.identity()));

        Set<Long> likedIds = trackLikeRepository.findByUsername(auth.getName()).stream()
                .map(TrackLike::getTrackId)
                .collect(Collectors.toSet());

        // Piesele șterse între timp lipsesc din byId și sunt sărite
        return ids.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .filter(t -> TrackController.canSee(t, auth))
                .peek(t -> t.setLiked(likedIds.contains(t.getId())))
                .toList();
    }
}