package com.example.musicapp.controller;

import com.example.musicapp.model.Track;
import com.example.musicapp.model.User;
import com.example.musicapp.repository.PlaylistRepository;
import com.example.musicapp.repository.TrackLikeRepository;
import com.example.musicapp.repository.TrackRepository;
import com.example.musicapp.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Contul utilizatorului logat: profil și schimbarea parolei.
// Stă separat de /api/auth (care e public), ca să ceară mereu token.
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final TrackRepository trackRepository;
    private final PlaylistRepository playlistRepository;
    private final TrackLikeRepository trackLikeRepository;

    public AccountController(UserRepository users, PasswordEncoder encoder, TrackRepository trackRepository,
                             PlaylistRepository playlistRepository, TrackLikeRepository trackLikeRepository) {
        this.users = users;
        this.encoder = encoder;
        this.trackRepository = trackRepository;
        this.playlistRepository = playlistRepository;
        this.trackLikeRepository = trackLikeRepository;
    }

    public record AccountInfo(String username, long tracks, long privateTracks, long playlists, long likes) {
    }

    public record PasswordChange(String currentPassword, String newPassword) {
    }

    @GetMapping
    public AccountInfo info(Authentication auth) {
        String username = auth.getName();
        List<Track> mine = trackRepository.findAll().stream()
                .filter(t -> username.equals(t.getOwner()))
                .toList();
        long privateCount = mine.stream().filter(t -> Boolean.FALSE.equals(t.getIsPublic())).count();
        return new AccountInfo(
                username,
                mine.size(),
                privateCount,
                playlistRepository.findByOwnerOrderByIdAsc(username).size(),
                trackLikeRepository.findByUsername(username).size());
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(@RequestBody PasswordChange req, Authentication auth) {
        User user = users.findByUsername(auth.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Contul nu mai există."));
        }
        // 403 (nu 401): parola veche e greșită, dar sesiunea rămâne validă
        if (req.currentPassword() == null || !encoder.matches(req.currentPassword(), user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Parola actuală nu e corectă."));
        }
        if (req.newPassword() == null || req.newPassword().length() < 6) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Parola nouă trebuie să aibă minim 6 caractere."));
        }
        if (encoder.matches(req.newPassword(), user.getPasswordHash())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Parola nouă trebuie să fie diferită de cea actuală."));
        }
        user.setPasswordHash(encoder.encode(req.newPassword()));
        users.save(user);
        return ResponseEntity.ok(Map.of("message", "Parola a fost schimbată."));
    }
}