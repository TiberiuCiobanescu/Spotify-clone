package com.example.musicapp.controller;

import com.example.musicapp.model.User;
import com.example.musicapp.repository.UserRepository;
import com.example.musicapp.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    public record AuthRequest(String username, String password) {
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthRequest req) {
        String username = req.username() == null ? "" : req.username().trim();
        if (username.length() < 3 || req.password() == null || req.password().length() < 6) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Username minim 3 caractere, parolă minim 6."));
        }
        if (users.existsByUsername(username)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Username-ul e deja folosit."));
        }
        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(encoder.encode(req.password()));
        users.save(user);
        return ResponseEntity.ok(Map.of("token", jwt.generate(username), "username", username));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {
        String username = req.username() == null ? "" : req.username().trim();
        User user = users.findByUsername(username).orElse(null);
        if (user == null || req.password() == null
                || !encoder.matches(req.password(), user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Username sau parolă greșite."));
        }
        return ResponseEntity.ok(Map.of("token", jwt.generate(user.getUsername()), "username", user.getUsername()));
    }
}